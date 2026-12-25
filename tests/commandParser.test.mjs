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
  // 2. Remove `export interface ... { ... }` and multi-line `export type ...` / `type ...`
  out = out.replace(/export\s+interface\s+\w+\s*\{[\s\S]*?\n\}\s*/g, '');
  out = out.replace(/(?:export\s+)?type\s+\w+\s*=[\s\S]*?(?=\n\n|\nexport\s|\n\/\*\*|$)/g, '');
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
    .replace(/function\s+parseQtySpec\s*\([^)]*\)\s*:\s*ParsedQtySpec\s*\{/g, 'function parseQtySpec(rawToken) {')
    .replace(/function\s+resolveProduct\s*\([\s\S]*?\)\s*:\s*\{[\s\S]*?\}\s*\|\s*\{[\s\S]*?\}\s*\|\s*\{[\s\S]*?\}\s*\{/g, 'function resolveProduct(productToken, template, forcedSkuCode) {')
    .replace(/function\s+parseSingleOrderSegment\s*\([\s\S]*?\)\s*:\s*\{[\s\S]*?\}\s*\|\s*\{[\s\S]*?\}\s*\|\s*\{[\s\S]*?\}\s*\{/g, 'function parseSingleOrderSegment(segment, template, forcedSkuCode, simulatedQtyBySku) {')
    .replace(/function\s+getCommandSuggestions\s*\([\s\S]*?\)\s*:\s*OrderItem\[\]\s*\{/g, 'function getCommandSuggestions(rawInput, template, limit = 6) {')
    .replace(/function\s+parseCommand\s*\([\s\S]*?\)\s*:\s*ParsedCommandResult\s*\{/g, 'function parseCommand(rawInput, template, forcedSkuCode, allTemplates) {')
    .replace(/function\s+resolveMultiLineItems\s*\([\s\S]*?\)\s*:\s*\{[\s\S]*?\}\s*\|\s*\{[\s\S]*?\}\s*\|\s*null\s*\{/g, 'function resolveMultiLineItems(rawToken, template) {')
    .replace(/function\s+parseAdvancedShortcut\s*\([\s\S]*?\)\s*:\s*ParsedCommandResult\s*\|\s*null\s*\{/g, 'function parseAdvancedShortcut(trimmed, template) {')
    .replace(/function\s+applyQuantityPatches\s*\([\s\S]*?\)\s*:\s*OrderTemplate\[\]\s*\{/g, 'function applyQuantityPatches(templates, patches) {')
    .replace(/function\s+codeToDigit\s*\([^)]*\)\s*:\s*string\s*\|\s*null/g, 'function codeToDigit(code)')
    .replace(/function\s+codeToCrypticChar\s*\([^)]*\)\s*:\s*string\s*\|\s*null/g, 'function codeToCrypticChar(code, shiftKey = false)')
    .replace(/function\s+isStepUpEvent\s*\([^)]*\)\s*:\s*boolean/g, 'function isStepUpEvent(e)')
    .replace(/function\s+isStepDownEvent\s*\([^)]*\)\s*:\s*boolean/g, 'function isStepDownEvent(e)')
    .replace(/function\s+isMacPlatform\s*\(\)\s*:\s*boolean/g, 'function isMacPlatform()')
    .replace(/function\s+modKeyLabel\s*\(\)\s*:\s*string/g, 'function modKeyLabel()')
    .replace(/function\s+getWeekdayShortEn\s*\([^)]*\)\s*:\s*string/g, 'function getWeekdayShortEn(dateStr)')
    .replace(/\s+as\s+const/g, '')
    .replace(/new Set<[^\n;]+\(\)/g, 'new Set()')
    .replace(/new Map<[^\n;]+\(\)/g, 'new Map()')
    .replace(/:\s*(OrderItem|ApplyOperation|DayUpdate)(\[\])?/g, '')
    .replace(/:\s*ParsedQtySpec\b/g, '')
    .replace(/:\s*string\s*\|\s*null\b/g, '')
    .replace(/:\s*number\b/g, '')
    .replace(/:\s*string\b/g, '')
    .replace(/:\s*boolean\b/g, '')
    .replace(/\s+as\s+number\[\]/g, '');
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
emitModule('src/domain/dateLabel.ts');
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

const { parseCommand, parseDaySelector, getCommandSuggestions } = await import(pathToFileURL(commandParserPath).href);
const { codeToDigit, codeToCrypticChar, isStepUpEvent, isStepDownEvent } = await import(pathToFileURL(keyboardPath).href);
const { applyQuantityPatches } = await import(pathToFileURL(setQuantitiesPath).href);
const { getThaiWeekdayShort } = await import(pathToFileURL(path.join(tmpRoot, 'src/domain/dateLabel.mjs')).href);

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
    { l: 1, c: 'SKU10022', d: 'นมสด 2L', g: 'Dairy', p: '', n: '', m: 10, q: [10, 0, 20, 0, 0, 0] },
    { l: 2, c: 'SKU10024', d: 'น้ำเชื่อม 1L', g: 'Syrup', p: '', n: '', m: 5, q: [0, 0, 0, 0, 0, 0] },
    { l: 3, c: 'SKU20099', d: 'แก้ว 16oz', g: 'Packaging', p: '', n: '', m: 50, q: [0, 0, 0, 0, 0, 0] },
    { l: 4, c: 'SKU30099', d: 'ฝา 16oz', g: 'Packaging', p: '', n: '', m: 50, q: [0, 0, 0, 0, 0, 0] },
  ],
};

const f3Template = {
  id: 'F3',
  file: '14599_F3.xlsx',
  days: sampleTemplate.days,
  items: [
    { l: 1, c: 'T8000378', d: 'CD-PAULS WHIPPING CREAM1L/12', g: 'CD-Condiment', p: '', n: '', m: 12, q: [0, 0, 0, 0, 0, 0] },
    { l: 2, c: 'T8000403', d: 'CD-WHOLE MILK 5L MEIJI/169OZ', g: 'CD-Condiment', p: '', n: '', m: 5, q: [10, 10, 5, 0, 0, 0] },
    { l: 5, c: 'TL000022', d: 'CD-WHOLE MILK box', g: 'CD-Condiment', p: '', n: '', m: 20, q: [20, 0, 0, 0, 0, 0] },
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

describe('parseCommand (Amadeus Pro v5.3.0)', () => {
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

  it('supports Thai Kedmanee fallback tokens (ฟสส, ม, ข, ท, แพ)', () => {
    assert.equal(parseCommand('ป', sampleTemplate).kind, 'error');

    const resAll = parseCommand('22 20 ฟสส', sampleTemplate);
    assert.equal(resAll.kind, 'apply');
    assert.deepEqual(resAll.dayIndices, [0, 1, 2, 3, 4, 5]);

    const resMult = parseCommand('22 2ท all', sampleTemplate);
    assert.equal(resMult.kind, 'apply');
    assert.equal(resMult.qty, 20);

    const resClr = parseCommand('22 แพ', sampleTemplate);
    assert.equal(resClr.kind, 'apply');
    assert.equal(resClr.qty, 0);
    assert.equal(resClr.previewTotal, 0);
  });

  it('supports Line number lookup ("5 10 all"), explicit "#2 5 all", and flags Line-vs-Suffix ambiguity safely', () => {
    const resLine5 = parseCommand('5 10 all', f3Template);
    assert.equal(resLine5.kind, 'apply');
    assert.equal(resLine5.item.c, 'TL000022');
    assert.equal(resLine5.item.l, 5);
    assert.equal(resLine5.previewTotal, 60);

    const resAmb = parseCommand('2 5 all', f3Template);
    assert.equal(resAmb.kind, 'ambiguous');
    assert.equal(resAmb.matches[0].c, 'T8000403');
    assert.equal(resAmb.matches[1].c, 'TL000022');

    const resExplicit = parseCommand('#2 5 all', f3Template);
    assert.equal(resExplicit.kind, 'apply');
    assert.equal(resExplicit.item.c, 'T8000403');
  });

  it('supports Smart Qty syntax: Multiple (2m), relative (+/-), and row clear (cr)', () => {
    // 2m on Line 5 (Mult=20) => 40
    const resMult = parseCommand('5 2m all', f3Template);
    assert.equal(resMult.kind, 'apply');
    assert.equal(resMult.qty, 40);
    assert.equal(resMult.multipleWarning, null);
    assert.equal(resMult.previewTotal, 240);

    // Relative +10 on #2 (current q: [10, 10, 5, 0, 0, 0]) for days 1,3 => [20, 10, 15, 0, 0, 0]
    const resPlus = parseCommand('#2 +10 1,3', f3Template);
    assert.equal(resPlus.kind, 'apply');
    assert.deepEqual(resPlus.operations[0].dayUpdates, [
      { dayIdx: 0, qty: 20 },
      { dayIdx: 2, qty: 15 },
    ]);
    assert.equal(resPlus.previewTotal, 45);

    // Relative -15 on #2 day 3 (current 5) clamps at 0
    const resMinus = parseCommand('#2 -15 3', f3Template);
    assert.equal(resMinus.kind, 'apply');
    assert.deepEqual(resMinus.operations[0].dayUpdates, [{ dayIdx: 2, qty: 0 }]);

    // Row clear shorthand: "5 cr" clears all days, "#2 cr 1-2" clears days 1-2
    const resClearAll = parseCommand('5 cr', f3Template);
    assert.equal(resClearAll.kind, 'apply');
    assert.equal(resClearAll.previewTotal, 0);
    assert.equal(resClearAll.dayIndices.length, 6);

    const resClearRange = parseCommand('#2 cr 1-2', f3Template);
    assert.equal(resClearRange.kind, 'apply');
    assert.equal(resClearRange.previewTotal, 5);
  });

  it('supports Batch semicolon (;) commands with sequential simulation', () => {
    const res = parseCommand('1 2m all; #2 +5 1-2; 5 cr', f3Template);
    assert.equal(res.kind, 'apply');
    assert.equal(res.operations.length, 3);
    assert.equal(res.operations[0].item.c, 'T8000378');
    assert.equal(res.operations[0].qty, 24);
    assert.equal(res.operations[1].item.c, 'T8000403');
    assert.deepEqual(res.operations[1].dayUpdates, [
      { dayIdx: 0, qty: 15 },
      { dayIdx: 1, qty: 15 },
    ]);
    assert.equal(res.operations[2].item.c, 'TL000022');
    assert.equal(res.operations[2].previewTotal, 0);
  });

  it('supports 2-Char System Commands (OR, EP, ES, EZ, CL, EX, ?, UD, RD, RM, TN, TP, GT, GL, PN, PP, SR, FM, FO, FA)', () => {
    const allTpls = [f3Template, sampleTemplate];
    assert.deepEqual(parseCommand('GT F3', sampleTemplate, undefined, allTpls), {
      kind: 'switchTemplate',
      target: 'id',
      templateId: 'F3',
    });
    assert.deepEqual(parseCommand('TN', f3Template, undefined, allTpls), {
      kind: 'switchTemplate',
      target: 'next',
    });
    assert.deepEqual(parseCommand('TP', f3Template, undefined, allTpls), {
      kind: 'switchTemplate',
      target: 'prev',
    });
    assert.equal(parseCommand('SR milk', f3Template).kind, 'filter');
    assert.equal(parseCommand('SR milk', f3Template).search, 'milk');
    assert.equal(parseCommand('SR', f3Template).search, '');
    assert.equal(parseCommand('FM', f3Template).onlyInvalid, true);
    assert.equal(parseCommand('FO', f3Template).onlyOrdered, true);
    assert.equal(parseCommand('FA', f3Template).reset, true);
    assert.equal(parseCommand('UD', f3Template).kind, 'undo');
    assert.equal(parseCommand('RD', f3Template).kind, 'redo');
    assert.equal(parseCommand('RM', f3Template).kind, 'autoRound');
    assert.equal(parseCommand('?', f3Template).kind, 'help');
    assert.equal(parseCommand('OR', f3Template).kind, 'navOrder');
    assert.equal(parseCommand('EP', f3Template).kind, 'navExport');
    assert.equal(parseCommand('ES', f3Template).kind, 'exportSeparate');
    assert.equal(parseCommand('EZ', f3Template).kind, 'exportZip');
    assert.equal(parseCommand('CL', f3Template).kind, 'clearAll');
    assert.equal(parseCommand('EX', f3Template).kind, 'exitApp');
    const resJump = parseCommand('GL 5', f3Template);
    assert.equal(resJump.kind, 'jumpLine');
    assert.equal(resJump.item.c, 'TL000022');
    assert.deepEqual(parseCommand('PN', f3Template), { kind: 'pageNav', direction: 'next' });
    assert.deepEqual(parseCommand('PP', f3Template), { kind: 'pageNav', direction: 'prev' });
  });

  it('suggests items by Line, SKU, or Name for Tab autocomplete', () => {
    const byName = getCommandSuggestions('whip', f3Template);
    assert.equal(byName.length, 1);
    assert.equal(byName[0].c, 'T8000378');

    const byMilk = getCommandSuggestions('milk', f3Template);
    assert.equal(byMilk.length, 2);

    const byThaiName = getCommandSuggestions('นมสด', sampleTemplate);
    assert.equal(byThaiName.length, 1);
    assert.equal(byThaiName[0].c, 'SKU10022');
  });

  it('reports specific error parts without mutating template', () => {
    const eSyntax = parseCommand('22 20', sampleTemplate);
    assert.equal(eSyntax.kind, 'error');
    assert.equal(eSyntax.part, 'syntax');

    const eExtra = parseCommand('22 20 all extra', sampleTemplate);
    assert.equal(eExtra.kind, 'error');
    assert.equal(eExtra.part, 'syntax');

    const eQty = parseCommand('22 abc all', sampleTemplate);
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
  it('maps digits, letters, and Amadeus Pro operators regardless of keyboard layout', () => {
    assert.equal(codeToDigit('Digit0'), '0');
    assert.equal(codeToDigit('Numpad4'), '4');
    assert.equal(codeToDigit('KeyA'), null);
    assert.equal(codeToCrypticChar('Digit5', false), '5');
    assert.equal(codeToCrypticChar('Digit3', true), '#');
    assert.equal(codeToCrypticChar('Equal', true), '+');
    assert.equal(codeToCrypticChar('Semicolon', false), ';');
    assert.equal(codeToCrypticChar('Period', false), '.');
    assert.equal(codeToCrypticChar('Slash', false), '/');
    assert.equal(codeToCrypticChar('Slash', true), '?');
    assert.equal(codeToCrypticChar('KeyM', false), 'm');
    assert.equal(codeToCrypticChar('Comma', false), ',');
    assert.equal(codeToCrypticChar('Minus', false), '-');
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
    assert.deepEqual(sampleTemplate.items[0].q, [10, 0, 20, 0, 0, 0]);
  });
});

describe('getThaiWeekdayShort / getWeekdayShortEn (table header weekday labels)', () => {
  it('parses DD/MM/YYYY, Buddhist Era, and ISO dates into EN uppercase 3-letter weekdays', () => {
    assert.equal(getThaiWeekdayShort('28/10/2024'), 'MON');
    assert.equal(getThaiWeekdayShort('29/10/2024'), 'TUE');
    assert.equal(getThaiWeekdayShort('30/10/2024'), 'WED');
    assert.equal(getThaiWeekdayShort('31/10/2024'), 'THU');
    assert.equal(getThaiWeekdayShort('01/11/2024'), 'FRI');
    assert.equal(getThaiWeekdayShort('02/11/2024'), 'SAT');
    assert.equal(getThaiWeekdayShort('03/11/2024'), 'SUN');
    assert.equal(getThaiWeekdayShort('28/10/2567'), 'MON');
    assert.equal(getThaiWeekdayShort('2024-10-28'), 'MON');
    assert.equal(getThaiWeekdayShort(''), '');
  });
});

describe('parseCommand v5.14.0 cryptic upgrades', () => {
  it('supports wd/we/odd/even, multi-line range, cp day, fw, and clr all', () => {
  // Day selectors
  assert.deepEqual(parseDaySelector('wd', 7), { ok: true, indices: [0, 1, 2, 3, 4] });
  assert.deepEqual(parseDaySelector('we', 7), { ok: true, indices: [5, 6] });
  assert.deepEqual(parseDaySelector('odd', 7), { ok: true, indices: [0, 2, 4, 6] });
  assert.deepEqual(parseDaySelector('even', 7), { ok: true, indices: [1, 3, 5] });

  const tpl = {
    id: 'F3',
    file: '14599_F3.xlsx',
    days: Array.from({ length: 7 }, (_, i) => ({ date: `${28 + i}/10/2024`, so: `SO${i + 1}` })),
    items: [
      { l: 1, c: 'T8001', d: 'ITEM 1', g: 'G1', m: 1, q: [10, 0, 0, 0, 0, 0, 0] },
      { l: 2, c: 'T8002', d: 'ITEM 2', g: 'G1', m: 2, q: [0, 0, 0, 0, 0, 0, 0] },
      { l: 3, c: 'T8003', d: 'ITEM 3', g: 'G1', m: 1, q: [5, 0, 0, 0, 0, 0, 0] },
    ],
  };

  // Multi-line range
  const rangeRes = parseCommand('1-3 10 wd', tpl);
  assert.equal(rangeRes.kind, 'apply');
  assert.equal(rangeRes.operations.length, 3);
  assert.deepEqual(rangeRes.dayIndices, [0, 1, 2, 3, 4]);

  // Fill week (2-char prefix FW <line>)
  const fwRes = parseCommand('FW 1', tpl);
  assert.equal(fwRes.kind, 'apply');
  assert.equal(fwRes.qty, 10);
  assert.equal(fwRes.previewTotal, 70);

  // Copy day
  const cpRes = parseCommand('CP 1 2-3', tpl);
  assert.equal(cpRes.kind, 'apply');
  assert.equal(cpRes.operations.length, 2);
  assert.deepEqual(cpRes.dayIndices, [1, 2]);

  // Clear entire template (2-char CL)
  const clrRes = parseCommand('CL', tpl);
  assert.equal(clrRes.kind, 'clearAll');
});
});

describe('parseCommand v7.14.0 pure 2-char command system', () => {
  it('accepts 2-char EX/OR/EP/ES/EZ/CL/? and rejects legacy 1-char & long aliases', () => {
    const tpl = { id: 'F1.8', file: 'f18.xlsx', storeCode: '14599', storeName: 'Test', days: [{ so: 'SO1', date: '28/10/2026' }], items: [] };
    assert.deepEqual(parseCommand('EX', null), { kind: 'exitApp' });
    assert.deepEqual(parseCommand('ex', null), { kind: 'exitApp' });
    assert.deepEqual(parseCommand('OR', tpl), { kind: 'navOrder' });
    assert.deepEqual(parseCommand('EP', tpl), { kind: 'navExport' });
    assert.deepEqual(parseCommand('ES', tpl), { kind: 'exportSeparate' });
    assert.deepEqual(parseCommand('EZ', tpl), { kind: 'exportZip' });
    assert.deepEqual(parseCommand('CL', tpl), { kind: 'clearAll' });
    assert.deepEqual(parseCommand('?', tpl), { kind: 'help' });

    for (const old of ['exit', 'x', 'ป', 'u', 'r', 'round', 'exp', 'gui', 'imp', 'quit', 'so', 'rf', 'help', 'undo', 'redo', 'grp', 'clr all', 'clear']) {
      assert.equal(parseCommand(old, tpl).kind, 'error', `Legacy alias "${old}" must be rejected in v7.14.0`);
    }
  });
});

describe('parseCommand v7.3.0 group filter (GR)', () => {
  it('filters by exact/partial group name and resets with GR ALL', () => {
    const tpl = {
      id: 'A1.6',
      file: 'a16.xlsx',
      storeCode: '14599',
      storeName: 'One Bangkok',
      days: [{ so: 'SO1', date: '28/10/2026' }],
      items: [
        { l: 1, c: 'A1', d: 'Cup', g: 'PP-Paper & Package', m: 1, q: [0], p: '', n: '' },
        { l: 2, c: 'B1', d: 'Press', g: 'BE-Brewing Equipment', m: 1, q: [0], p: '', n: '' },
      ],
    };
    const r1 = parseCommand('GR paper', tpl);
    assert.equal(r1.kind, 'filter');
    assert.equal(r1.group, 'PP-Paper & Package');
    const r2 = parseCommand('GR ALL', tpl);
    assert.equal(r2.kind, 'filter');
    assert.equal(r2.group, '');
    const r3 = parseCommand('GR unknown', tpl);
    assert.equal(r3.kind, 'error');
  });
});
