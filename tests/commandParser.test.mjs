import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

/**
 * Lightweight zero-dependency TS loader for pure domain/application unit tests
 * so `npm test` runs directly on Node 18+ without needing extra test frameworks.
 */
function stripTsTypes(src) {
  let out = src;
  // 1. Remove `import type ...;`
  out = out.replace(/^\s*import\s+type\s+[^;]+;\s*$/gm, '');
  // 2. Remove `export interface ... { ... }` and multi-line `export type ... = ...;`
  out = out.replace(/export\s+interface\s+\w+\s*\{[\s\S]*?\n\}\s*/g, '');
  out = out.replace(/export\s+type\s+\w+\s*=[\s\S]*?(?=\n\n|\nexport\s|\n\/\*\*|$)/g, '');
  // 3. Rewrite local relative imports to .mjs
  out = out.replace(/(from\s+['"])(\.[^'"]+)(['"])/g, (_, p1, spec, p3) => {
    const clean = spec.endsWith('.mjs') ? spec : `${spec}.mjs`;
    return `${p1}${clean}${p3}`;
  });
  // 4. Strip parameter/return type annotations on functions in our pure domain files
  out = out
    .replace(/function\s+itemTotal\s*\([^)]*\)\s*:\s*number/g, 'function itemTotal(it)')
    .replace(/function\s+getMultipleWarningMessage\s*\([^)]*\)\s*:\s*string\s*\|\s*null/g, 'function getMultipleWarningMessage(qty, multiple)')
    .replace(/function\s+normalizeDayToken\s*\([^)]*\)\s*:\s*string/g, 'function normalizeDayToken(raw)')
    .replace(/function\s+parseDaySelector\s*\([\s\S]*?\)\s*:\s*\{[\s\S]*?\}\s*\|\s*\{[\s\S]*?\}\s*\{/g, 'function parseDaySelector(token, dayCount) {')
    .replace(/function\s+parseCommand\s*\([\s\S]*?\)\s*:\s*ParsedCommandResult\s*\{/g, 'function parseCommand(rawInput, template, forcedSkuCode) {')
    .replace(/function\s+applyQuantityPatches\s*\([\s\S]*?\)\s*:\s*OrderTemplate\[\]\s*\{/g, 'function applyQuantityPatches(templates, patches) {')
    .replace(/function\s+codeToDigit\s*\([^)]*\)\s*:\s*string\s*\|\s*null/g, 'function codeToDigit(code)')
    .replace(/function\s+codeToCrypticChar\s*\([^)]*\)\s*:\s*string\s*\|\s*null/g, 'function codeToCrypticChar(code, shiftKey = false)')
    .replace(/function\s+isStepUpEvent\s*\([^)]*\)\s*:\s*boolean/g, 'function isStepUpEvent(e)')
    .replace(/function\s+isStepDownEvent\s*\([^)]*\)\s*:\s*boolean/g, 'function isStepDownEvent(e)')
    .replace(/function\s+isMacPlatform\s*\(\)\s*:\s*boolean/g, 'function isMacPlatform()')
    .replace(/function\s+modKeyLabel\s*\(\)\s*:\s*string/g, 'function modKeyLabel()')
    .replace(/new Set<[^\n;]+\(\)/g, 'new Set()')
    .replace(/const\s+candidates:\s*OrderItem\[\]\s*=/g, 'const candidates =')
    .replace(/new Map<[^\n;]+\(\)/g, 'new Map()')
    .replace(/let\s+matchedItem:\s*OrderItem\s*\|\s*undefined;/g, 'let matchedItem;')
    .replace(/:\s*number\b/g, '')
    .replace(/:\s*string\b/g, '')
    .replace(/:\s*boolean\b/g, '')
    .replace(/as\s+number\[\]/g, '');
  return out;
}

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'exportso-test-'));

function emitModule(relPath) {
  const srcPath = path.join(rootDir, relPath);
  const dstPath = path.join(tmpRoot, relPath.replace(/\.ts$/, '.mjs'));
  fs.mkdirSync(path.dirname(dstPath), { recursive: true });
  const raw = fs.readFileSync(srcPath, 'utf8');
  fs.writeFileSync(dstPath, stripTsTypes(raw), 'utf8');
  return dstPath;
}

emitModule('src/domain/keyboard.ts');
emitModule('src/application/setQuantities.ts');

const orderMathDst = path.join(tmpRoot, 'src/utils/orderMath.mjs');
fs.mkdirSync(path.dirname(orderMathDst), { recursive: true });
fs.writeFileSync(
  orderMathDst,
  `export function itemTotal(it) { return it.q.reduce((s, v) => s + (Number(v) || 0), 0); }\n`,
  'utf8',
);

const cellRulesDst = path.join(tmpRoot, 'src/validators/cellRules.mjs');
fs.mkdirSync(path.dirname(cellRulesDst), { recursive: true });
fs.writeFileSync(
  cellRulesDst,
  `export function getMultipleWarningMessage(qty, multiple) {
    const m = Math.max(1, Number(multiple) || 1);
    if (qty > 0 && m > 1 && qty % m !== 0) {
      return \`จำนวน \${qty} ไม่ลงตัวกับ Multiple (\${m}) — ควรสั่งเป็นพหุคูณของ \${m}\`;
    }
    return null;
  }\n`,
  'utf8',
);

const commandParserPath = emitModule('src/domain/commandParser.ts');
const keyboardPath = path.join(tmpRoot, 'src/domain/keyboard.mjs');
const setQuantitiesPath = path.join(tmpRoot, 'src/application/setQuantities.mjs');

const { parseCommand, parseDaySelector } = await import(pathToFileURL(commandParserPath).href);
const { codeToDigit, codeToCrypticChar, isStepUpEvent, isStepDownEvent } = await import(pathToFileURL(keyboardPath).href);
const { applyQuantityPatches } = await import(pathToFileURL(setQuantitiesPath).href);

const sampleTemplate = {
  id: 'TL000022',
  file: 'ExportSO_TL000022.xlsx',
  days: [
    { date: '01/12/2026', so: 'SO-001' },
    { date: '02/12/2026', so: 'SO-002' },
    { date: '03/12/2026', so: 'SO-003' },
    { date: '04/12/2026', so: 'SO-004' },
    { date: '05/12/2026', so: 'SO-005' },
    { date: '06/12/2026', so: 'SO-006' },
  ],
  items: [
    { l: 1, c: 'SKU10022', d: 'นมสด 2L', g: 'Dairy', p: '', n: '', m: 10, q: [0, 0, 0, 0, 0, 0] },
    { l: 2, c: 'SKU10024', d: 'น้ำเชื่อม 1L', g: 'Syrup', p: '', n: '', m: 5, q: [0, 0, 0, 0, 0, 0] },
    { l: 3, c: 'SKU20099', d: 'แก้ว 16oz', g: 'Packaging', p: '', n: '', m: 50, q: [0, 0, 0, 0, 0, 0] },
    { l: 4, c: 'SKU30099', d: 'ฝา 16oz', g: 'Packaging', p: '', n: '', m: 50, q: [0, 0, 0, 0, 0, 0] },
  ],
};

describe('parseDaySelector', () => {
  it('parses all, single day, comma list, spaces around delimiters, and ranges', () => {
    assert.deepEqual(parseDaySelector('all', 6), { ok: true, indices: [0, 1, 2, 3, 4, 5] });
    assert.deepEqual(parseDaySelector('3', 6), { ok: true, indices: [2] });
    assert.deepEqual(parseDaySelector('2,4,6', 6), { ok: true, indices: [1, 3, 5] });
    assert.deepEqual(parseDaySelector('2, 4, 6', 6), { ok: true, indices: [1, 3, 5] });
    assert.deepEqual(parseDaySelector('1-5', 6), { ok: true, indices: [0, 1, 2, 3, 4] });
    assert.deepEqual(parseDaySelector('1 - 5', 6), { ok: true, indices: [0, 1, 2, 3, 4] });
    assert.deepEqual(parseDaySelector('1-2,6', 6), { ok: true, indices: [0, 1, 5] });
  });

  it('rejects out-of-range or malformed day selectors', () => {
    assert.equal(parseDaySelector('7', 6).ok, false);
    assert.equal(parseDaySelector('0', 6).ok, false);
    assert.equal(parseDaySelector('5-2', 6).ok, false);
    assert.equal(parseDaySelector('abc', 6).ok, false);
  });
});

describe('parseCommand (Cryptic mode)', () => {
  it('parses valid suffix command "22 20 all"', () => {
    const res = parseCommand('22 20 all', sampleTemplate);
    assert.equal(res.kind, 'apply');
    assert.equal(res.item.c, 'SKU10022');
    assert.equal(res.qty, 20);
    assert.deepEqual(res.dayIndices, [0, 1, 2, 3, 4, 5]);
    assert.equal(res.previewTotal, 120);
    assert.equal(res.multipleWarning, null);
  });

  it('parses comma days with spaces "24 10 2, 4, 6" and range "24 12 1 - 5" with Multiple warning', () => {
    const res1 = parseCommand('24 10 2, 4, 6', sampleTemplate);
    assert.equal(res1.kind, 'apply');
    assert.deepEqual(res1.dayIndices, [1, 3, 5]);
    assert.equal(res1.multipleWarning, null);

    const res2 = parseCommand('24 12 1 - 5', sampleTemplate);
    assert.equal(res2.kind, 'apply');
    assert.deepEqual(res2.dayIndices, [0, 1, 2, 3, 4]);
    assert.ok(res2.multipleWarning && res2.multipleWarning.includes('Multiple'));
  });

  it('supports Thai Kedmanee fallback tokens (ป, ฟสส, ม, ข)', () => {
    assert.equal(parseCommand('ป', sampleTemplate).kind, 'export');

    const resAll = parseCommand('22 20 ฟสส', sampleTemplate);
    assert.equal(resAll.kind, 'apply');
    assert.deepEqual(resAll.dayIndices, [0, 1, 2, 3, 4, 5]);

    const resList = parseCommand('24 10 2ม4ม6', sampleTemplate);
    assert.equal(resList.kind, 'apply');
    assert.deepEqual(resList.dayIndices, [1, 3, 5]);

    const resRange = parseCommand('24 10 1ข5', sampleTemplate);
    assert.equal(resRange.kind, 'apply');
    assert.deepEqual(resRange.dayIndices, [0, 1, 2, 3, 4]);
  });

  it('supports Line number lookup ("5 10 all"), explicit "#1 12 all", and flags Line-vs-Suffix ambiguity safely', () => {
    const f3Template = {
      id: 'F3',
      file: '14599_F3.xlsx',
      days: sampleTemplate.days,
      items: [
        { l: 1, c: 'T8000378', d: 'CD-PAULS WHIPPING CREAM1L/12', g: 'CD-Condiment', p: '', n: '', m: 12, q: [0, 0, 0, 0, 0, 0] },
        { l: 2, c: 'T8000403', d: 'CD-WHOLE MILK 5L MEIJI/169OZ', g: 'CD-Condiment', p: '', n: '', m: 5, q: [0, 0, 0, 0, 0, 0] },
        { l: 5, c: 'TL000022', d: 'CD-WHOLE MILK box', g: 'CD-Condiment', p: '', n: '', m: 20, q: [0, 0, 0, 0, 0, 0] },
      ],
    };
    // Exact bug reproduction from screenshot: "5 10 all" matches Line 5 (TL000022)
    const resLine5 = parseCommand('5 10 all', f3Template);
    assert.equal(resLine5.kind, 'apply');
    assert.equal(resLine5.item.c, 'TL000022');
    assert.equal(resLine5.item.l, 5);
    assert.equal(resLine5.previewTotal, 60);

    // Ambiguity check: "2 5 all" matches both Line 2 (T8000403) and suffix ...2 (TL000022)
    const resAmb = parseCommand('2 5 all', f3Template);
    assert.equal(resAmb.kind, 'ambiguous');
    assert.equal(resAmb.matches[0].c, 'T8000403');
    assert.equal(resAmb.matches[1].c, 'TL000022');

    // Explicit "#2 5 all" resolves Line 2 directly with zero ambiguity
    const resExplicit = parseCommand('#2 5 all', f3Template);
    assert.equal(resExplicit.kind, 'apply');
    assert.equal(resExplicit.item.c, 'T8000403');
  });

  it('supports exact SKU code match and "x" export command', () => {
    const resExact = parseCommand('SKU10022 30 1', sampleTemplate);
    assert.equal(resExact.kind, 'apply');
    assert.equal(resExact.item.c, 'SKU10022');
    assert.equal(resExact.previewTotal, 30);

    const resExport = parseCommand('x', sampleTemplate);
    assert.equal(resExport.kind, 'export');
  });

  it('returns ambiguous without guessing when suffix matches multiple SKUs', () => {
    const res = parseCommand('99 100 all', sampleTemplate);
    assert.equal(res.kind, 'ambiguous');
    assert.equal(res.matches.length, 2);

    const resolved = parseCommand('99 100 all', sampleTemplate, 'SKU30099');
    assert.equal(resolved.kind, 'apply');
    assert.equal(resolved.item.c, 'SKU30099');
  });

  it('reports specific error parts without mutating template', () => {
    const eSyntax = parseCommand('22 20', sampleTemplate);
    assert.equal(eSyntax.kind, 'error');
    assert.equal(eSyntax.part, 'syntax');

    const eExtra = parseCommand('22 20 all extra', sampleTemplate);
    assert.equal(eExtra.kind, 'error');
    assert.equal(eExtra.part, 'syntax');

    const eQty = parseCommand('22 -5 all', sampleTemplate);
    assert.equal(eQty.kind, 'error');
    assert.equal(eQty.part, 'qty');

    const eDays = parseCommand('22 20 9', sampleTemplate);
    assert.equal(eDays.kind, 'error');
    assert.equal(eDays.part, 'days');

    const eProd = parseCommand('777 20 all', sampleTemplate);
    assert.equal(eProd.kind, 'error');
    assert.equal(eProd.part, 'product');
  });
});

describe('keyboard helpers (Thai/English event.code)', () => {
  it('maps digits, letters, comma, and hyphen regardless of keyboard layout', () => {
    assert.equal(codeToDigit('Digit0'), '0');
    assert.equal(codeToDigit('Digit7'), '7');
    assert.equal(codeToDigit('Numpad4'), '4');
    assert.equal(codeToDigit('KeyA'), null);
    assert.equal(codeToCrypticChar('Digit5', false), '5');
    assert.equal(codeToCrypticChar('KeyA', false), 'a');
    assert.equal(codeToCrypticChar('KeyL', false), 'l');
    assert.equal(codeToCrypticChar('KeyX', false), 'x');
    assert.equal(codeToCrypticChar('Comma', false), ',');
    assert.equal(codeToCrypticChar('Minus', false), '-');
    assert.equal(codeToCrypticChar('NumpadSubtract', false), '-');
    assert.equal(isStepUpEvent({ code: 'Equal', key: 'ช' }), true);
    assert.equal(isStepDownEvent({ code: 'Minus', key: 'ข' }), true);
  });
});

describe('applyQuantityPatches (unified setQuantities)', () => {
  it('applies multiple patches atomically and preserves D365FO metadata untouched', () => {
    const next = applyQuantityPatches([sampleTemplate], [
      { tplId: 'TL000022', skuCode: 'SKU10022', dayIdx: 0, qty: 20 },
      { tplId: 'TL000022', skuCode: 'SKU10022', dayIdx: 2, qty: 30 },
      { tplId: 'TL000022', skuCode: 'SKU10022', dayIdx: 4, qty: -10 },
    ]);
    assert.deepEqual(next[0].items[0].q, [20, 0, 30, 0, 0, 0]);
    assert.equal(next[0].file, 'ExportSO_TL000022.xlsx');
    assert.equal(next[0].items[0].c, 'SKU10022');
    assert.deepEqual(sampleTemplate.items[0].q, [0, 0, 0, 0, 0, 0]);
  });
});
