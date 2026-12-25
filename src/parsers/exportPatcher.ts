import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import { clearWorkbooksDb, loadAllWorkbooksFromDb } from '../db/appDb';
import type { OrderTemplate } from '../types/order';
import { itemTotal } from '../utils/orderMath';
import { writeQtyIntoOriginal } from './xlsxQtyWriter';

export interface ExportResult {
  fileName: string;
  preservedOriginal: boolean;
}

export interface ZipExportResult {
  fileName: string;
  count: number;
  allPreserved: boolean;
  missingOriginalCount: number;
}

// In-memory cache of original uploaded D365FO ExportSO workbooks (keyed by templateId)
// backed by Dexie.js IndexedDB so exports patch ONLY Qty cells and Totals.
const originalWorkbookCache = new Map<string, { buffer: ArrayBuffer; sheetName: string }>();

export function setOriginalWorkbookEntry(tplId: string, entry: { buffer: ArrayBuffer; sheetName: string }): void {
  originalWorkbookCache.set(tplId, entry);
}

export function getOriginalWorkbookEntry(tplId: string): { buffer: ArrayBuffer; sheetName: string } | undefined {
  return originalWorkbookCache.get(tplId);
}

export function clearOriginalWorkbookCache(): void {
  originalWorkbookCache.clear();
  void clearWorkbooksDb();
}

export async function hydrateWorkbookCacheFromDb(): Promise<number> {
  const entries = await loadAllWorkbooksFromDb();
  entries.forEach((rec, tplId) => {
    if (rec?.buffer) {
      originalWorkbookCache.set(tplId, { buffer: rec.buffer, sheetName: rec.sheetName });
    }
  });
  return entries.size;
}

function patchOriginalWorkbookQtyOnly(
  tpl: OrderTemplate,
  cached: { buffer: ArrayBuffer; sheetName: string },
): XLSX.WorkBook {
  const wb = XLSX.read(new Uint8Array(cached.buffer.slice(0)), { type: 'array', cellStyles: true, cellDates: true });
  const ws = wb.Sheets[cached.sheetName] || wb.Sheets[wb.SheetNames[0]];
  const dayTotals = tpl.days.map(() => 0);
  let grandTotal = 0;

  const setNumCell = (r: number, c: number, val: number) => {
    const addr = XLSX.utils.encode_cell({ r, c });
    if (val > 0) {
      ws[addr] = { t: 'n', v: val };
    } else {
      delete ws[addr];
    }
  };

  tpl.items.forEach((it, itemIdx) => {
    const rowIdx = 11 + itemIdx;
    const sum = itemTotal(it);
    grandTotal += sum;
    tpl.days.forEach((_, dayIdx) => {
      const v = Math.max(0, Math.floor(Number(it.q[dayIdx]) || 0));
      dayTotals[dayIdx] += v;
      setNumCell(rowIdx, 7 + dayIdx, v);
    });
    setNumCell(rowIdx, 7 + tpl.days.length, sum);
  });

  const totalRowIdx = 11 + tpl.items.length;
  tpl.days.forEach((_, dayIdx) => {
    setNumCell(totalRowIdx, 7 + dayIdx, dayTotals[dayIdx]);
  });
  setNumCell(totalRowIdx, 7 + tpl.days.length, grandTotal);

  return wb;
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

function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

/** Find each item's row in the original file by its code, so blank rows cannot shift quantities. */
function writeBack(tpl: OrderTemplate, cached: { buffer: ArrayBuffer; sheetName: string }): Promise<Uint8Array> {
  const wb = XLSX.read(new Uint8Array(cached.buffer.slice(0)), { type: 'array' });
  const ws = wb.Sheets[cached.sheetName] || wb.Sheets[wb.SheetNames[0]];
  const data = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '', range: 0 });
  const rows: number[] = [];
  for (let r = 11; r < data.length; r++) {
    const code = String(data[r][1] || '').trim();
    const desc = String(data[r][2] || '').trim();
    if (!code && String(data[r][3] || '').trim().toLowerCase() === 'total') continue;
    if (code || desc) {
      if (tpl.items[rows.length]?.c !== code) {
        throw new Error(`${tpl.id}: row ${r + 1} does not match the original file. Re-import the .xlsx.`);
      }
      rows.push(r + 1);
    }
  }
  if (rows.length !== tpl.items.length) throw new Error(`${tpl.id}: item count differs from the original file.`);
  return writeQtyIntoOriginal(cached.buffer, cached.sheetName, { days: tpl.days, items: tpl.items, rows });
}

export async function exportTemplateXlsx(
  tpl: OrderTemplate,
  storeCode: string,
  storeName: string,
): Promise<ExportResult> {
  const cached = originalWorkbookCache.get(tpl.id);
  const fname = tpl.file || `${storeCode || 'Store'}_${tpl.id}.xlsx`;
  if (!cached) throw new Error(`${tpl.id}: original file not found. Re-import the .xlsx.`);
  const out = await writeBack(tpl, cached);
  const type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  downloadBlob(new Blob([out as BlobPart], { type }), fname);
  return { fileName: fname, preservedOriginal: true };
}

export function exportAllTemplatesXlsx(templates: OrderTemplate[], storeCode: string, storeName: string): ExportResult {
  const wb = XLSX.utils.book_new();
  let allPreserved = templates.length > 0;
  templates.forEach((tpl) => {
    const cached = originalWorkbookCache.get(tpl.id);
    if (cached) {
      const srcWb = patchOriginalWorkbookQtyOnly(tpl, cached);
      const ws = srcWb.Sheets[cached.sheetName] || srcWb.Sheets[srcWb.SheetNames[0]];
      XLSX.utils.book_append_sheet(wb, ws, String(tpl.id).slice(0, 31));
    } else {
      allPreserved = false;
      const ws = buildWorksheetForTemplate(tpl, storeCode, storeName);
      XLSX.utils.book_append_sheet(wb, ws, String(tpl.id).slice(0, 31));
    }
  });
  const fname = `${storeCode || 'Store'}_All_Templates_ExportSO.xlsx`;
  XLSX.writeFile(wb, fname);
  return { fileName: fname, preservedOriginal: allPreserved };
}

export async function exportSeparateTemplatesXlsx(
  templates: OrderTemplate[],
  storeCode: string,
  storeName: string,
): Promise<{ count: number; allPreserved: boolean }> {
  let allPreserved = templates.length > 0;
  for (let i = 0; i < templates.length; i++) {
    const res = await exportTemplateXlsx(templates[i], storeCode, storeName);
    if (!res.preservedOriginal) allPreserved = false;
    if (i < templates.length - 1) {
      await new Promise((r) => setTimeout(r, 260));
    }
  }
  return { count: templates.length, allPreserved };
}

export async function exportAllAsZipForD365FO(
  templates: OrderTemplate[],
  storeCode: string,
  storeName: string,
): Promise<ZipExportResult> {
  const zip = new JSZip();
  const usedNames = new Set<string>();
  let allPreserved = templates.length > 0;
  let missingOriginalCount = 0;

  const uniqueZipName = (rawName: string, fallbackId: string): string => {
    const clean = (rawName || `${storeCode || 'Store'}_${fallbackId}.xlsx`).replace(/[\\/]/g, '_');
    const dotIdx = clean.lastIndexOf('.');
    const base = dotIdx > 0 ? clean.slice(0, dotIdx) : clean;
    const ext = dotIdx > 0 ? clean.slice(dotIdx) : '.xlsx';
    let candidate = `${base}${ext}`;
    let counter = 2;
    while (usedNames.has(candidate.toLowerCase())) {
      candidate = `${base}_${counter}${ext}`;
      counter++;
    }
    usedNames.add(candidate.toLowerCase());
    return candidate;
  };

  for (const tpl of templates) {
    const cached = originalWorkbookCache.get(tpl.id);
    if (!cached) throw new Error(`${tpl.id}: original file not found. Re-import the .xlsx.`);
    const out = await writeBack(tpl, cached);
    zip.file(uniqueZipName(tpl.file, tpl.id), out);
  }

  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
  const now = new Date();
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const fname = `${storeCode || 'Store'}_D365FO_ExportSO_${stamp}.zip`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fname;
  a.click();
  URL.revokeObjectURL(url);

  return { fileName: fname, count: templates.length, allPreserved, missingOriginalCount };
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
