import * as XLSX from 'xlsx';
import { saveWorkbookToDb } from '../db/appDb';
import type { OrderItem, OrderTemplate } from '../types/order';
import { setOriginalWorkbookEntry } from './exportPatcher';

export interface ImportResult {
  templates: OrderTemplate[];
  storeCode: string;
  storeName: string;
  activeTemplateId: string;
  importedCount: number;
  failedFiles: number;
  isJsonReplace: boolean;
}

/**
 * Parses D365FO ExportSO .xlsx / .xls files (and .json backups) into OrderTemplate[]
 * while persisting original workbook ArrayBuffers into Dexie.js IndexedDB.
 */
export async function importOrderFiles(
  fileList: FileList | File[],
  existingTemplates: OrderTemplate[],
  currentStoreCode: string,
  currentStoreName: string,
): Promise<ImportResult> {
  const files = Array.from(fileList || []).filter(Boolean);
  let nextTemplates = [...existingTemplates];
  let storeCode = currentStoreCode;
  let storeName = currentStoreName;
  let activeTemplateId = existingTemplates[0]?.id || '';
  let importedCount = 0;
  let failedFiles = 0;
  let isJsonReplace = false;

  for (const file of files) {
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.json')) {
      try {
        const text = await file.text();
        const parsed = JSON.parse(text) as {
          storeCode?: string;
          storeName?: string;
          activeTemplateId?: string;
          templates?: OrderTemplate[];
        };
        if (!parsed || !Array.isArray(parsed.templates) || parsed.templates.length === 0) {
          throw new Error('Invalid JSON');
        }
        nextTemplates = parsed.templates;
        storeCode = parsed.storeCode || parsed.templates[0]?.storeCode || storeCode;
        storeName = parsed.storeName || parsed.templates[0]?.storeName || storeName;
        activeTemplateId = parsed.activeTemplateId || parsed.templates[0]?.id || '';
        importedCount += parsed.templates.length;
        isJsonReplace = true;
      } catch {
        failedFiles++;
      }
      continue;
    }

    if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
      try {
        const buffer = await file.arrayBuffer();
        const wb = XLSX.read(new Uint8Array(buffer), { type: 'array' });
        let foundInFile = 0;

        wb.SheetNames.forEach((sName) => {
          const ws = wb.Sheets[sName];
          const rows = XLSX.utils.sheet_to_json<(string | number)[]>(ws, { header: 1, defval: '' });
          if (rows.length < 12) return;

          const tplId = String(rows[6]?.[0] || sName).trim();
          const sc = String(rows[6]?.[2] || storeCode || '').trim();
          const sn = String(rows[7]?.[2] || storeName || '').trim();

          const days: { so: string; date: string }[] = [];
          const headerRow = rows[10] || [];
          for (let c = 7; c < headerRow.length; c++) {
            if (String(headerRow[c]).trim().toLowerCase() === 'qty') {
              days.push({
                so: String(rows[4]?.[c] || '').trim(),
                date: String(rows[9]?.[c] || '').trim(),
              });
            }
          }
          if (days.length === 0) return;

          const items: OrderItem[] = [];
          for (let r = 11; r < rows.length; r++) {
            const row = rows[r];
            const code = String(row[1] || '').trim();
            const desc = String(row[2] || '').trim();
            const grp = String(row[3] || '').trim();
            if (!code && grp.toLowerCase() === 'total') continue;
            if (!code && !desc) continue;
            const mult = Math.max(1, Number(row[6]) || 1);
            const qtys = days.map((_, i) => Math.max(0, Math.floor(Number(row[7 + i]) || 0)));
            items.push({
              l: Number(row[0]) || items.length + 1,
              c: code,
              d: desc,
              g: grp || 'Other',
              p: String(row[4] || '').trim(),
              n: String(row[5] || '').trim(),
              m: mult,
              q: qtys,
            });
          }

          if (items.length > 0) {
            const idx = nextTemplates.findIndex((t) => t.id === tplId);
            const newTpl: OrderTemplate = { id: tplId, file: file.name, storeCode: sc, storeName: sn, days, items };
            if (idx >= 0) nextTemplates[idx] = newTpl;
            else nextTemplates.push(newTpl);

            const rawCopy = buffer.slice(0);
            setOriginalWorkbookEntry(tplId, { buffer: rawCopy, sheetName: sName });
            void saveWorkbookToDb(tplId, { buffer: rawCopy.slice(0), sheetName: sName, fileName: file.name });

            if (!storeCode && sc) storeCode = sc;
            if (!storeName && sn) storeName = sn;
            if (!activeTemplateId) activeTemplateId = tplId;
            foundInFile++;
            importedCount++;
          }
        });

        if (foundInFile === 0) failedFiles++;
      } catch {
        failedFiles++;
      }
      continue;
    }

    failedFiles++;
  }

  return { templates: nextTemplates, storeCode, storeName, activeTemplateId, importedCount, failedFiles, isJsonReplace };
}
