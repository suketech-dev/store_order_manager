import JSZip from 'jszip';

export interface QtyGrid {
  days: unknown[];
  items: { q: number[] }[];
  /** Excel row number of each item in the original file */
  rows: number[];
}

const FIRST_DAY_COL = 8; // column H

const colName = (n: number): string =>
  n > 26 ? colName(Math.floor((n - 1) / 26)) + colName(((n - 1) % 26) + 1) : String.fromCharCode(64 + n);
const colIndex = (s: string): number => [...s].reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0);

const CELL = /<((?:\w+:)?)c\b[^>]*?(?:\/>|>[\s\S]*?<\/(?:\w+:)?c>)/g;

/** Set one numeric cell inside a row, keeping its style. Formula cells are never overwritten. */
function setCell(cells: string, col: number, row: number, val: number, prefix: string, style: string): string {
  const all = [...cells.matchAll(CELL)].map((m) => {
    const ref = m[0].match(/\br="([A-Z]+)\d+"/);
    if (!ref) throw new Error('Unsupported worksheet: cell without reference');
    return { xml: m[0], at: m.index, col: colIndex(ref[1]) };
  });
  const old = all.find((c) => c.col === col);
  if (old && /<(?:\w+:)?f\b/.test(old.xml)) return cells;
  if (!old && val <= 0) return cells;

  const s = old ? (old.xml.match(/\ss="(\d+)"/)?.[1] ?? '') : style;
  const attrs = `r="${colName(col)}${row}"${s ? ` s="${s}"` : ''}`;
  const next = val > 0 ? `<${prefix}c ${attrs}><${prefix}v>${val}</${prefix}v></${prefix}c>` : `<${prefix}c ${attrs}/>`;
  if (old) return cells.slice(0, old.at) + next + cells.slice(old.at + old.xml.length);
  const at = all.find((c) => c.col > col)?.at ?? cells.length;
  return cells.slice(0, at) + next + cells.slice(at);
}

function patchRow(xml: string, row: number, values: [number, number][]): string {
  const re = new RegExp(`<((?:\\w+:)?)row\\b[^>]*?\\br="${row}"[^>]*?(?:/>|>([\\s\\S]*?)</(?:\\w+:)?row>)`);
  const m = re.exec(xml);
  if (!m) throw new Error(`Original file has no row ${row}`);
  const [whole, prefix, inner = ''] = m;
  const open = whole.slice(0, whole.indexOf('>') + 1).replace(/\s*\/>$/, '>');
  const style = inner.match(new RegExp(`r="G${row}"[^>]*?\\ss="(\\d+)"|\\ss="(\\d+)"[^>]*?r="G${row}"`));
  const cells = values.reduce(
    (acc, [col, val]) => setCell(acc, col, row, val, prefix, style?.[1] ?? style?.[2] ?? ''),
    inner,
  );
  return xml.slice(0, m.index) + `${open}${cells}</${prefix}row>` + xml.slice(m.index + whole.length);
}

async function sheetPath(zip: JSZip, sheetName: string): Promise<string> {
  const wb = (await zip.file('xl/workbook.xml')?.async('string')) ?? '';
  const rels = (await zip.file('xl/_rels/workbook.xml.rels')?.async('string')) ?? '';
  const sheets = wb.match(/<(?:\w+:)?sheet\b[^>]*>/g) ?? [];
  const sheet = sheets.find((t) => t.includes(`name="${sheetName}"`)) ?? sheets[0];
  const rid = sheet?.match(/\br:id="([^"]+)"/)?.[1];
  const rel = (rels.match(/<Relationship\b[^>]*>/g) ?? []).find((t) => t.includes(`Id="${rid}"`));
  const target = rel?.match(/Target="([^"]+)"/)?.[1];
  if (!target) throw new Error('Cannot locate worksheet in original file');
  return target.startsWith('/') ? target.slice(1) : `xl/${target}`;
}

/** Write order quantities into the original .xlsx. No other cell or file part is changed. */
export async function writeQtyIntoOriginal(buffer: ArrayBuffer, sheetName: string, tpl: QtyGrid): Promise<Uint8Array> {
  const zip = await JSZip.loadAsync(buffer.slice(0));
  const path = await sheetPath(zip, sheetName);
  let xml = await zip.file(path)!.async('string');

  // Only the order (day qty) cells are written; totals and every other cell stay as imported
  tpl.items.forEach((it, i) => {
    xml = patchRow(
      xml,
      tpl.rows[i],
      tpl.days.map((_, d): [number, number] => [FIRST_DAY_COL + d, Math.max(0, Math.floor(Number(it.q[d]) || 0))]),
    );
  });
  zip.file(path, xml, { createFolders: false });
  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}
