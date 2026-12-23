import * as XLSX from 'xlsx';
import type { OrderItem, OrderTemplate } from '../types/order';
import { itemTotal } from './orderMath';

export interface ImportResult {
  templates: OrderTemplate[];
  storeCode: string;
  storeName: string;
  activeTemplateId: string;
  importedCount: number;
  failedFiles: number;
  isJsonReplace: boolean;
}

export function buildWorksheetForTemplate(
  tpl: OrderTemplate,
  storeCode: string,
  storeName: string,
): XLSX.WorkSheet {
  const aoa: (string | number | null)[][] = [];
  aoa.push(['Generate Excel/ExportSO:', 'GenerateExcel']);
  aoa.push([]);
  aoa.push([]);
  aoa.push([]);
  aoa.push(['Store order number', null, null, null, null, null, null, ...tpl.days.map((d) => d.so)]);
  aoa.push(['Template ID']);
  aoa.push([tpl.id, 'Code sun:', storeCode]);
  aoa.push([null, 'Store name:', storeName]);
  aoa.push([]);
  aoa.push([null, null, null, null, null, null, null, ...tpl.days.map((d) => d.date)]);
  aoa.push([
    'Line no.',
    'Code',
    'Description',
    'Groups',
    'Tracking Promotion',
    'Note',
    'Multiple Qty',
    ...tpl.days.map(() => 'Qty'),
    'Total',
  ]);

  const dayTotals = tpl.days.map(() => 0);
  let grandTotal = 0;

  tpl.items.forEach((it) => {
    const sum = itemTotal(it);
    grandTotal += sum;
    const qtys = tpl.days.map((_, idx) => {
      const v = Number(it.q[idx]) || 0;
      dayTotals[idx] += v;
      return v > 0 ? v : null;
    });
    aoa.push([it.l, it.c, it.d, it.g, it.p, it.n, it.m, ...qtys, sum > 0 ? sum : null]);
  });

  aoa.push([
    null,
    null,
    null,
    'Total',
    null,
    null,
    null,
    ...dayTotals.map((v) => (v > 0 ? v : null)),
    grandTotal > 0 ? grandTotal : null,
  ]);

  return XLSX.utils.aoa_to_sheet(aoa);
}

export function exportTemplateXlsx(tpl: OrderTemplate, storeCode: string, storeName: string): string {
  const wb = XLSX.utils.book_new();
  const ws = buildWorksheetForTemplate(tpl, storeCode, storeName);
  XLSX.utils.book_append_sheet(wb, ws, 'Worksheet');
  const fname = `${storeCode || 'Store'}_${tpl.id}.xlsx`;
  XLSX.writeFile(wb, fname);
  return fname;
}

export function exportAllTemplatesXlsx(templates: OrderTemplate[], storeCode: string, storeName: string): string {
  const wb = XLSX.utils.book_new();
  templates.forEach((tpl) => {
    const ws = buildWorksheetForTemplate(tpl, storeCode, storeName);
    XLSX.utils.book_append_sheet(wb, ws, String(tpl.id).slice(0, 31));
  });
  const fname = `${storeCode || 'Store'}_All_Templates_ExportSO.xlsx`;
  XLSX.writeFile(wb, fname);
  return fname;
}

export function exportOrderedCsv(templates: OrderTemplate[], storeCode: string): string {
  const rows: (string | number)[][] = [
    ['Template ID', 'Store Code', 'Line no.', 'Code', 'Description', 'Groups', 'Multiple Qty', 'Date', 'Store Order No', 'Qty'],
  ];
  templates.forEach((tpl) => {
    tpl.items.forEach((it) => {
      tpl.days.forEach((day, idx) => {
        const qty = Number(it.q[idx]) || 0;
        if (qty > 0) {
          rows.push([tpl.id, storeCode, it.l, it.c, it.d, it.g, it.m, day.date, day.so, qty]);
        }
      });
    });
  });
  const csv = '\uFEFF' + rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const fname = `${storeCode || 'Store'}_Ordered_Items.csv`;
  a.href = url;
  a.download = fname;
  a.click();
  URL.revokeObjectURL(url);
  return fname;
}

export function exportJsonBackup(templates: OrderTemplate[], storeCode: string, storeName: string): string {
  const blob = new Blob([JSON.stringify({ storeCode, storeName, templates }, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const fname = `${storeCode || 'Store'}_ExportSO_Backup.json`;
  a.href = url;
  a.download = fname;
  a.click();
  URL.revokeObjectURL(url);
  return fname;
}

export function downloadBlankTemplateXlsx(): void {
  const today = new Date();
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    return { date: `${dd}/${mm}/${d.getFullYear()}`, so: `SO0000${i + 1}` };
  });

  const sampleTemplate: OrderTemplate = {
    id: 'TPL1',
    file: 'ExportSO_Blank_Template.xlsx',
    storeCode: '00000',
    storeName: 'Sample Store',
    days,
    items: [
      {
        l: 1,
        c: 'SKU001',
        d: 'ตัวอย่างสินค้า (แก้ได้)',
        g: 'General',
        p: '',
        n: '',
        m: 10,
        q: days.map(() => 0),
      },
    ],
  };

  const wb = XLSX.utils.book_new();
  const ws = buildWorksheetForTemplate(sampleTemplate, '00000', 'Sample Store');
  XLSX.utils.book_append_sheet(wb, ws, 'Worksheet');
  XLSX.writeFile(wb, 'ExportSO_Blank_Template.xlsx');
}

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
