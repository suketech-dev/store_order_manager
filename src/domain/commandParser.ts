import type { OrderItem, OrderTemplate } from '../types/order';
import { itemTotal } from '../utils/orderMath';
import { getMultipleWarningMessage } from '../validators/cellRules';

export type CommandErrorPart = 'syntax' | 'product' | 'qty' | 'days';

export interface DayUpdate {
  dayIdx: number;
  qty: number;
}

export interface ApplyOperation {
  item: OrderItem;
  qty: number;
  dayIndices: number[];
  dayUpdates: DayUpdate[];
  multipleWarning: string | null;
  previewTotal: number;
  qtyLabel: string;
}

export type ParsedCommandResult =
  | { kind: 'empty' }
  | { kind: 'export' }
  | { kind: 'exitApp' }
  | { kind: 'help' }
  | { kind: 'undo' }
  | { kind: 'redo' }
  | { kind: 'autoRound' }
  | { kind: 'jumpLine'; lineNo: number; item: OrderItem }
  | { kind: 'pageNav'; direction: 'next' | 'prev' }
  | {
      kind: 'switchTemplate';
      target: 'next' | 'prev' | 'id';
      templateId?: string;
    }
  | {
      kind: 'filter';
      search?: string;
      group?: string;
      onlyOrdered?: boolean;
      onlyInvalid?: boolean;
      reset?: boolean;
      label: string;
    }
  | {
      kind: 'apply';
      item: OrderItem;
      qty: number;
      dayIndices: number[];
      multipleWarning: string | null;
      previewTotal: number;
      operations: ApplyOperation[];
    }
  | {
      kind: 'ambiguous';
      query: string;
      matches: OrderItem[];
      qty: number;
      dayIndices: number[];
    }
  | {
      kind: 'error';
      part: CommandErrorPart;
      message: string;
    };

/**
 * Normalizes common Thai Kedmanee layout characters for Cryptic day tokens
 * (e.g. "ฟสส" -> "all", "ม" -> ",", "ข" -> "-") in case text was pasted or entered via mobile IME.
 */
function normalizeDayToken(raw: string): string {
  const collapsed = raw.trim().toLowerCase().replace(/\s*,\s*/g, ',').replace(/\s*-\s*/g, '-');
  if (collapsed === 'ฟสส') return 'all';
  return collapsed.replace(/ม/g, ',').replace(/ข/g, '-');
}

/**
 * Parses day selector token:
 * - "all" or "*" -> [0, 1, ..., dayCount - 1]
 * - "3" -> [2]
 * - "2,4,6" or "2, 4, 6" -> [1, 3, 5]
 * - "1-5" or "1 - 5" -> [0, 1, 2, 3, 4]
 * - mixed "1-3,6" -> [0, 1, 2, 5]
 */
export function parseDaySelector(
  token: string,
  dayCount: number,
): { ok: true; indices: number[] } | { ok: false; message: string } {
  const clean = normalizeDayToken(token);
  if (!clean) {
    return { ok: false, message: 'กรุณาระบุวัน เช่น all, 3, 2,4,6 หรือ 1-5' };
  }
  if (dayCount <= 0) {
    return { ok: false, message: 'Template นี้ไม่มีคอลัมน์วันส่ง' };
  }
  if (clean === 'all' || clean === '*') {
    return { ok: true, indices: Array.from({ length: dayCount }, (_, i) => i) };
  }
  if (clean === 'wd' || clean === 'weekday' || clean === 'weekdays') {
    const indices = Array.from({ length: Math.min(5, dayCount) }, (_, i) => i);
    return { ok: true, indices };
  }
  if (clean === 'we' || clean === 'weekend') {
    const indices = Array.from({ length: dayCount }, (_, i) => i).filter((i) => i >= 5);
    if (indices.length === 0) {
      return { ok: false, message: 'Template นี้ไม่มีวันเสาร์-อาทิตย์ (วัน 6–7)' };
    }
    return { ok: true, indices };
  }
  if (clean === 'odd') {
    return { ok: true, indices: Array.from({ length: dayCount }, (_, i) => i).filter((i) => i % 2 === 0) };
  }
  if (clean === 'even') {
    const indices = Array.from({ length: dayCount }, (_, i) => i).filter((i) => i % 2 === 1);
    if (indices.length === 0) return { ok: false, message: 'Template นี้ไม่มีวันคู่' };
    return { ok: true, indices };
  }

  const indexSet = new Set<number>();
  const parts = clean.split(',');
  for (const part of parts) {
    const seg = part.trim();
    if (!seg) {
      return { ok: false, message: `รูปแบบวันไม่ถูกต้อง ("${token}")` };
    }
    if (seg.includes('-')) {
      const rangeParts = seg.split('-');
      if (rangeParts.length !== 2 || !/^\d+$/.test(rangeParts[0]) || !/^\d+$/.test(rangeParts[1])) {
        return { ok: false, message: `ช่วงวัน "${seg}" ไม่ถูกต้อง (ใช้เช่น 1-5)` };
      }
      const start = parseInt(rangeParts[0], 10);
      const end = parseInt(rangeParts[1], 10);
      if (start < 1 || end < 1 || start > dayCount || end > dayCount || start > end) {
        return { ok: false, message: `ช่วงวัน "${seg}" ต้องอยู่ระหว่าง 1–${dayCount} และวันเริ่มต้องไม่มากกว่าวันสิ้นสุด` };
      }
      for (let d = start; d <= end; d++) indexSet.add(d - 1);
    } else if (/^\d+$/.test(seg)) {
      const dayNum = parseInt(seg, 10);
      if (dayNum < 1 || dayNum > dayCount) {
        return { ok: false, message: `ลำดับวัน "${seg}" เกินช่วงของรอบนี้ (1–${dayCount})` };
      }
      indexSet.add(dayNum - 1);
    } else {
      return { ok: false, message: `ไม่รู้จักค่าวัน "${seg}" (ใช้ all, ตัวเลข 1–${dayCount}, รายการ 2,4,6 หรือช่วง 1-5)` };
    }
  }

  return { ok: true, indices: Array.from(indexSet).sort((a, b) => a - b) };
}

type ParsedQtySpec =
  | { ok: true; mode: 'set'; value: number; isMult: boolean; rawMultCount?: number }
  | { ok: true; mode: 'delta'; delta: number; isMult: boolean; rawMultCount?: number }
  | { ok: false; message: string };

/**
 * Parses smart quantity tokens:
 * - Exact integer: "10", "0"
 * - Multiple shorthand: "2m", "3m" (multiplied by item.m)
 * - Relative delta: "+10", "-5", "+2m", "-1m"
 */
function parseQtySpec(rawToken: string): ParsedQtySpec {
  const clean = rawToken.trim().toLowerCase().replace(/ท/g, 'm');
  if (/^\d+$/.test(clean)) {
    return { ok: true, mode: 'set', value: parseInt(clean, 10), isMult: false };
  }
  const multMatch = /^(\d+)m$/.exec(clean);
  if (multMatch) {
    return { ok: true, mode: 'set', value: parseInt(multMatch[1], 10), isMult: true, rawMultCount: parseInt(multMatch[1], 10) };
  }
  const deltaMatch = /^([+-])(\d+)(m)?$/.exec(clean);
  if (deltaMatch) {
    const sign = deltaMatch[1] === '-' ? -1 : 1;
    const mag = parseInt(deltaMatch[2], 10);
    const isMult = Boolean(deltaMatch[3]);
    return { ok: true, mode: 'delta', delta: sign * mag, isMult, rawMultCount: isMult ? sign * mag : undefined };
  }
  return {
    ok: false,
    message: `จำนวน "${rawToken}" ไม่ถูกต้อง — ใช้ตัวเลข (10), พหุคูณ (2m), เพิ่ม/ลด (+10, -5) หรือล้างแถว (c)`,
  };
}

function resolveProduct(
  productToken: string,
  template: OrderTemplate,
  forcedSkuCode?: string,
): { ok: true; item: OrderItem } | { ok: false; kind: 'ambiguous'; matches: OrderItem[] } | { ok: false; kind: 'error'; message: string } {
  if (forcedSkuCode) {
    const found = template.items.find((it) => it.c === forcedSkuCode);
    if (found) return { ok: true, item: found };
  }

  // 1. Explicit Line prefix: "#5" matches Line 5 strictly without suffix ambiguity
  if (/^#\d+$/.test(productToken)) {
    const lineNo = parseInt(productToken.slice(1), 10);
    const lineItem = template.items.find((it) => Number(it.l) === lineNo);
    if (!lineItem) {
      return { ok: false, kind: 'error', message: `ไม่พบแถว Line #${lineNo} ใน Template ${template.id}` };
    }
    return { ok: true, item: lineItem };
  }

  const qLower = productToken.toLowerCase();
  // 2. Exact SKU code match
  const exact = template.items.find((it) => it.c.toLowerCase() === qLower);
  if (exact) return { ok: true, item: exact };

  // 3. Combine Line number match (when purely numeric) + SKU suffix matches (deduped)
  const candidates: OrderItem[] = [];
  const seenCodes = new Set<string>();

  if (/^\d+$/.test(productToken)) {
    const lineNo = parseInt(productToken, 10);
    const lineItem = template.items.find((it) => Number(it.l) === lineNo);
    if (lineItem) {
      candidates.push(lineItem);
      seenCodes.add(lineItem.c);
    }
  }

  for (const it of template.items) {
    if (!seenCodes.has(it.c) && it.c.toLowerCase().endsWith(qLower)) {
      candidates.push(it);
      seenCodes.add(it.c);
    }
  }

  if (candidates.length === 0) {
    return { ok: false, kind: 'error', message: `ไม่พบแถวหรือรหัสสินค้า "${productToken}" ใน Template ${template.id}` };
  }
  if (candidates.length > 1) {
    return { ok: false, kind: 'ambiguous', matches: candidates };
  }
  return { ok: true, item: candidates[0] };
}

function parseSingleOrderSegment(
  segment: string,
  template: OrderTemplate,
  forcedSkuCode?: string,
  simulatedQtyBySku?: Map<string, number[]>,
): { ok: true; op: ApplyOperation } | { ok: false; kind: 'ambiguous'; query: string; matches: OrderItem[]; qty: number; dayIndices: number[] } | { ok: false; kind: 'error'; part: CommandErrorPart; message: string } {
  const rawTokens = segment.trim().split(/\s+/);
  if (rawTokens.length < 2) {
    return {
      ok: false,
      kind: 'error',
      part: 'syntax',
      message: 'รูปแบบคำสั่งไม่ครบ: ใช้ "<เลขแถว/รหัส> <จำนวน|2m|+10|c> <วัน>" เช่น 5 2m all หรือ 5 c',
    };
  }

  const productToken = rawTokens[0];
  const qtyTokenRaw = rawTokens[1];
  const qtyTokenLower = qtyTokenRaw.toLowerCase();

  // Clear shorthand: "<product> c" or "<product> clr [days]"
  const isClearShorthand = qtyTokenLower === 'c' || qtyTokenLower === 'clr' || qtyTokenLower === 'แ';
  let dayToken = '';
  let qtySpec: ParsedQtySpec;

  if (isClearShorthand) {
    dayToken = rawTokens.length >= 3 ? rawTokens.slice(2).join(' ') : 'all';
    qtySpec = { ok: true, mode: 'set', value: 0, isMult: false };
  } else {
    if (rawTokens.length < 3) {
      return {
        ok: false,
        kind: 'error',
        part: 'syntax',
        message: 'รูปแบบคำสั่งไม่ครบ: ใช้ "<เลขแถวหรือรหัส> <จำนวน> <วัน>" เช่น 5 10 all, 5 2m all หรือ 22 +10 1-5',
      };
    }
    dayToken = rawTokens.slice(2).join(' ');
    qtySpec = parseQtySpec(qtyTokenRaw);
  }

  const normalizedDayToken = normalizeDayToken(dayToken);
  if (/\s/.test(normalizedDayToken)) {
    return {
      ok: false,
      kind: 'error',
      part: 'syntax',
      message: 'รูปแบบคำสั่งเกินจำนวนส่วนที่กำหนด: ใช้ "<เลขแถวหรือรหัส> <จำนวน> <วัน>" เช่น 24 10 2,4,6',
    };
  }

  if (!qtySpec.ok) {
    return { ok: false, kind: 'error', part: 'qty', message: qtySpec.message };
  }

  const dayRes = parseDaySelector(normalizedDayToken, template.days.length);
  if (!dayRes.ok) {
    return { ok: false, kind: 'error', part: 'days', message: dayRes.message };
  }

  const prodRes = resolveProduct(productToken, template, forcedSkuCode);
  if (!prodRes.ok) {
    if (prodRes.kind === 'ambiguous') {
      const approxQty = qtySpec.mode === 'set' ? qtySpec.value : Math.abs(qtySpec.delta);
      return {
        ok: false,
        kind: 'ambiguous',
        query: productToken,
        matches: prodRes.matches,
        qty: approxQty,
        dayIndices: dayRes.indices,
      };
    }
    return { ok: false, kind: 'error', part: 'product', message: prodRes.message };
  }

  const item = prodRes.item;
  const multStep = Math.max(1, Number(item.m) || 1);
  const baseQ = simulatedQtyBySku?.get(item.c) ? [...(simulatedQtyBySku.get(item.c) as number[])] : [...item.q];
  const dayUpdates: DayUpdate[] = [];
  let firstWarning: string | null = null;
  let representativeQty = 0;
  let qtyLabel = '';

  if (qtySpec.mode === 'set') {
    const finalQty = qtySpec.isMult ? qtySpec.value * multStep : qtySpec.value;
    representativeQty = finalQty;
    qtyLabel = isClearShorthand
      ? '0 (ล้าง)'
      : qtySpec.isMult
        ? `${finalQty.toLocaleString()} (${qtySpec.rawMultCount}×M${multStep})`
        : finalQty.toLocaleString();
    for (const dIdx of dayRes.indices) {
      baseQ[dIdx] = finalQty;
      dayUpdates.push({ dayIdx: dIdx, qty: finalQty });
    }
    firstWarning = getMultipleWarningMessage(finalQty, item.m);
  } else {
    const deltaVal = qtySpec.isMult ? qtySpec.delta * multStep : qtySpec.delta;
    const signStr = deltaVal >= 0 ? '+' : '';
    qtyLabel = qtySpec.isMult
      ? `${signStr}${deltaVal.toLocaleString()} (${qtySpec.rawMultCount && qtySpec.rawMultCount > 0 ? '+' : ''}${qtySpec.rawMultCount}×M${multStep})`
      : `${signStr}${deltaVal.toLocaleString()}`;
    for (const dIdx of dayRes.indices) {
      const cur = Number(baseQ[dIdx]) || 0;
      const nextVal = Math.max(0, cur + deltaVal);
      baseQ[dIdx] = nextVal;
      dayUpdates.push({ dayIdx: dIdx, qty: nextVal });
      if (!firstWarning) {
        firstWarning = getMultipleWarningMessage(nextVal, item.m);
      }
    }
    representativeQty = dayUpdates[0]?.qty ?? 0;
  }

  if (simulatedQtyBySku) {
    simulatedQtyBySku.set(item.c, baseQ);
  }

  const previewTotal = itemTotal({ ...item, q: baseQ });
  return {
    ok: true,
    op: {
      item,
      qty: representativeQty,
      dayIndices: dayRes.indices,
      dayUpdates,
      multipleWarning: firstWarning,
      previewTotal,
      qtyLabel,
    },
  };
}

/**
 * Suggests matching items by Line number, SKU code, or product name for Tab autocomplete.
 */
export function getCommandSuggestions(
  rawInput: string,
  template: OrderTemplate | null,
  limit = 6,
): OrderItem[] {
  if (!template) return [];
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed.includes(' ') || trimmed.includes(';')) return [];
  if (/^[/?#]/.test(trimmed)) return [];

  const q = trimmed.toLowerCase();
  // Skip reserved 1-letter system commands
  if (['x', 'u', 'r', 't', 'f', 'g', 'ป', 'exp'].includes(q)) return [];

  const exactLine: OrderItem[] = [];
  const skuMatches: OrderItem[] = [];
  const nameMatches: OrderItem[] = [];
  const seen = new Set<string>();

  for (const it of template.items) {
    if (/^\d+$/.test(q) && Number(it.l) === parseInt(q, 10)) {
      exactLine.push(it);
      seen.add(it.c);
    }
  }
  for (const it of template.items) {
    if (!seen.has(it.c) && it.c.toLowerCase().includes(q)) {
      skuMatches.push(it);
      seen.add(it.c);
    }
  }
  for (const it of template.items) {
    if (!seen.has(it.c) && (`${it.d} ${it.g}`).toLowerCase().includes(q)) {
      nameMatches.push(it);
      seen.add(it.c);
    }
  }

  return [...exactLine, ...skuMatches, ...nameMatches].slice(0, limit);
}

/**
 * Pure parser for Amadeus Pro Cryptic Command Mode (v5.3.0):
 * - System commands: x (export), ? (help), u/undo, r/redo, round, t <id>/tn/tp, /<text>, f m/o/all
 * - Smart Qty: "<product> <qty|2m|+10|-5> <days>", "<product> c [days]"
 * - Batch mode: separate multiple commands with ";" (e.g. "1 12 all; 2 2m 1-5; 5 c")
 */

/**
 * Expands a line-range or comma list token (e.g. "1-5", "1,3,5", "#1-3") into matching OrderItems.
 * Returns null if the token is not a multi-line range/list selector.
 */
function resolveMultiLineItems(
  rawToken: string,
  template: OrderTemplate,
): { ok: true; items: OrderItem[] } | { ok: false; message: string } | null {
  const clean = rawToken.replace(/^#/, '');
  if (!/^[\d,\-]+$/.test(clean) || (!clean.includes(',') && !clean.includes('-'))) {
    return null;
  }
  const lineSet = new Set<number>();
  for (const part of clean.split(',')) {
    const seg = part.trim();
    if (!seg) return { ok: false, message: `รูปแบบช่วงแถว "${rawToken}" ไม่ถูกต้อง` };
    if (seg.includes('-')) {
      const rp = seg.split('-');
      if (rp.length !== 2 || !/^\d+$/.test(rp[0]) || !/^\d+$/.test(rp[1])) {
        return { ok: false, message: `ช่วงแถว "${seg}" ไม่ถูกต้อง (ใช้เช่น 1-5)` };
      }
      const start = parseInt(rp[0], 10);
      const end = parseInt(rp[1], 10);
      if (start < 1 || end < start) {
        return { ok: false, message: `ช่วงแถว "${seg}" ต้องเรียงจากน้อยไปมาก` };
      }
      for (let ln = start; ln <= end; ln++) lineSet.add(ln);
    } else if (/^\d+$/.test(seg)) {
      lineSet.add(parseInt(seg, 10));
    }
  }
  const items = template.items.filter((it) => lineSet.has(Number(it.l)));
  if (items.length === 0) {
    return { ok: false, message: `ไม่พบแถว "${rawToken}" ใน Template ${template.id}` };
  }
  return { ok: true, items };
}

/**
 * Parses advanced Amadeus-style cryptic shortcuts before single/batch segments:
 * - "cp <srcDay> <targetDays>" : copy all ordered SKUs from srcDay to targetDays (e.g. "cp 1 2", "cp 1 2-5", "cp 1 all")
 * - "clr all" / "clear"        : clear all ordered rows in current template (reversible via Undo)
 * - "<line> fw|fill"           : fill row's day-1 qty across the full week
 * - "<range> <qty|2m|+10|c> [days]" : apply to multiple lines (e.g. "1-4 10 all", "1,3,5 2m wd", "2-5 c")
 */
function parseAdvancedShortcut(
  trimmed: string,
  template: OrderTemplate,
): ParsedCommandResult | null {
  const lower = trimmed.toLowerCase();

  // Clear entire template: "clr all" or "clear"
  if (lower === 'clr all' || lower === 'clear') {
    const orderedItems = template.items.filter((it) => itemTotal(it) > 0);
    if (orderedItems.length === 0) {
      return { kind: 'error', part: 'qty', message: `Template ${template.id} ยังไม่มียอดสั่งให้ล้าง` };
    }
    const allDays = Array.from({ length: template.days.length }, (_, i) => i);
    const ops: ApplyOperation[] = orderedItems.map((item) => ({
      item,
      qty: 0,
      dayIndices: allDays,
      dayUpdates: allDays.map((dayIdx) => ({ dayIdx, qty: 0 })),
      multipleWarning: null,
      previewTotal: 0,
      qtyLabel: '0 (ล้าง)',
    }));
    return {
      kind: 'apply',
      item: ops[0].item,
      qty: 0,
      dayIndices: allDays,
      multipleWarning: null,
      previewTotal: 0,
      operations: ops,
    };
  }

  // Copy day: "cp <srcDay> <targetDays>"
  const cpMatch = /^cp\s+(\d+)\s+(.+)$/i.exec(trimmed);
  if (cpMatch) {
    const srcDayNum = parseInt(cpMatch[1], 10);
    if (srcDayNum < 1 || srcDayNum > template.days.length) {
      return { kind: 'error', part: 'days', message: `วันต้นทาง "${srcDayNum}" เกินช่วงของรอบนี้ (1–${template.days.length})` };
    }
    const targetRes = parseDaySelector(cpMatch[2], template.days.length);
    if (!targetRes.ok) {
      return { kind: 'error', part: 'days', message: targetRes.message };
    }
    const srcIdx = srcDayNum - 1;
    const targetIndices = targetRes.indices.filter((i) => i !== srcIdx);
    if (targetIndices.length === 0) {
      return { kind: 'error', part: 'days', message: 'วันปลายทางซ้ำกับวันต้นทาง' };
    }
    const ops: ApplyOperation[] = [];
    for (const item of template.items) {
      const srcQty = Number(item.q[srcIdx]) || 0;
      const baseQ = [...item.q];
      let changed = false;
      const dayUpdates: DayUpdate[] = [];
      for (const dIdx of targetIndices) {
        if ((Number(baseQ[dIdx]) || 0) !== srcQty) changed = true;
        baseQ[dIdx] = srcQty;
        dayUpdates.push({ dayIdx: dIdx, qty: srcQty });
      }
      if (!changed) continue;
      ops.push({
        item,
        qty: srcQty,
        dayIndices: targetIndices,
        dayUpdates,
        multipleWarning: getMultipleWarningMessage(srcQty, item.m),
        previewTotal: itemTotal({ ...item, q: baseQ }),
        qtyLabel: `cp#${srcDayNum}=${srcQty}`,
      });
    }
    if (ops.length === 0) {
      return { kind: 'error', part: 'qty', message: `ไม่พบยอดที่แตกต่างจากวัน #${srcDayNum} ให้คัดลอก` };
    }
    return {
      kind: 'apply',
      item: ops[0].item,
      qty: ops[0].qty,
      dayIndices: targetIndices,
      multipleWarning: ops.find((o) => o.multipleWarning)?.multipleWarning ?? null,
      previewTotal: ops[0].previewTotal,
      operations: ops,
    };
  }

  // Fill week shorthand: "<product> fw" or "<product> fill"
  const fwMatch = /^(\S+)\s+(fw|fill)$/i.exec(trimmed);
  if (fwMatch) {
    const prodRes = resolveProduct(fwMatch[1], template);
    if (!prodRes.ok) {
      if (prodRes.kind === 'ambiguous') {
        const allDays = Array.from({ length: template.days.length }, (_, i) => i);
        return { kind: 'ambiguous', query: fwMatch[1], matches: prodRes.matches, qty: 0, dayIndices: allDays };
      }
      return { kind: 'error', part: 'product', message: prodRes.message };
    }
    const item = prodRes.item;
    const day1Qty = Number(item.q[0]) || 0;
    const allDays = Array.from({ length: template.days.length }, (_, i) => i);
    const baseQ = allDays.map(() => day1Qty);
    const op: ApplyOperation = {
      item,
      qty: day1Qty,
      dayIndices: allDays,
      dayUpdates: allDays.map((dayIdx) => ({ dayIdx, qty: day1Qty })),
      multipleWarning: getMultipleWarningMessage(day1Qty, item.m),
      previewTotal: itemTotal({ ...item, q: baseQ }),
      qtyLabel: `${day1Qty} (ทั้งสัปดาห์)`,
    };
    return {
      kind: 'apply',
      item,
      qty: day1Qty,
      dayIndices: allDays,
      multipleWarning: op.multipleWarning,
      previewTotal: op.previewTotal,
      operations: [op],
    };
  }

  // Multi-line range / list: "1-5 10 all", "1,3,5 2m wd", "#2-4 c"
  const tokens = trimmed.split(/\s+/);
  if (tokens.length >= 2) {
    const multiRes = resolveMultiLineItems(tokens[0], template);
    if (multiRes) {
      if (!multiRes.ok) {
        return { kind: 'error', part: 'product', message: multiRes.message };
      }
      const rest = tokens.slice(1).join(' ');
      const ops: ApplyOperation[] = [];
      for (const item of multiRes.items) {
        const segRes = parseSingleOrderSegment(`#${item.l} ${rest}`, template, item.c);
        if (!segRes.ok) {
          if (segRes.kind === 'error') {
            return { kind: 'error', part: segRes.part, message: segRes.message };
          }
          return null;
        }
        ops.push(segRes.op);
      }
      const daySet = new Set<number>();
      ops.forEach((o) => o.dayIndices.forEach((d) => daySet.add(d)));
      return {
        kind: 'apply',
        item: ops[0].item,
        qty: ops[0].qty,
        dayIndices: Array.from(daySet).sort((a, b) => a - b),
        multipleWarning: ops.find((o) => o.multipleWarning)?.multipleWarning ?? null,
        previewTotal: ops[0].previewTotal,
        operations: ops,
      };
    }
  }

  return null;
}

export function parseCommand(
  rawInput: string,
  template: OrderTemplate | null,
  forcedSkuCode?: string,
  allTemplates?: OrderTemplate[],
): ParsedCommandResult {
  const trimmed = rawInput.trim();
  if (!trimmed) return { kind: 'empty' };

  const lowerTrimmed = trimmed.toLowerCase();

  // 1. System commands
  if (lowerTrimmed === 'x' || lowerTrimmed === 'ป' || lowerTrimmed === 'exp') return { kind: 'export' };
  if (lowerTrimmed === 'exit' || lowerTrimmed === 'quit' || lowerTrimmed === 'so') return { kind: 'exitApp' };
  if (lowerTrimmed === '?' || lowerTrimmed === 'help') return { kind: 'help' };
  if (lowerTrimmed === 'u' || lowerTrimmed === 'undo') return { kind: 'undo' };
  if (lowerTrimmed === 'r' || lowerTrimmed === 'redo') return { kind: 'redo' };
  if (lowerTrimmed === 'round') return { kind: 'autoRound' };
  if (lowerTrimmed === 'tn') return { kind: 'switchTemplate', target: 'next' };
  if (lowerTrimmed === 'tp') return { kind: 'switchTemplate', target: 'prev' };
  if (lowerTrimmed === 'pn') return { kind: 'pageNav', direction: 'next' };
  if (lowerTrimmed === 'pp') return { kind: 'pageNav', direction: 'prev' };

  // Jump/scroll to Line number: "g 45" or "g #45"
  if (/^g\s+#?\d+$/i.test(trimmed)) {
    if (!template) {
      return { kind: 'error', part: 'syntax', message: 'ยังไม่ได้โหลดไฟล์ Template' };
    }
    const lineNo = parseInt(trimmed.split(/\s+/)[1].replace(/^#/, ''), 10);
    const lineItem = template.items.find((it) => Number(it.l) === lineNo);
    if (!lineItem) {
      return { kind: 'error', part: 'product', message: `ไม่พบแถว Line #${lineNo} ใน Template ${template.id}` };
    }
    return { kind: 'jumpLine', lineNo, item: lineItem };
  }

  // Switch template by ID: "t f3", "t a1.6"
  if (/^t\s+\S+$/i.test(trimmed)) {
    const targetRaw = trimmed.split(/\s+/)[1].toLowerCase();
    if (allTemplates && allTemplates.length > 0) {
      const exact = allTemplates.find((t) => t.id.toLowerCase() === targetRaw);
      const prefix = exact || allTemplates.find((t) => t.id.toLowerCase().startsWith(targetRaw));
      if (!prefix) {
        return {
          kind: 'error',
          part: 'syntax',
          message: `ไม่พบ Template "${targetRaw.toUpperCase()}" (ที่มีอยู่: ${allTemplates.map((t) => t.id).join(', ')})`,
        };
      }
      return { kind: 'switchTemplate', target: 'id', templateId: prefix.id };
    }
    return { kind: 'switchTemplate', target: 'id', templateId: targetRaw.toUpperCase() };
  }

  // Quick search filter: "/milk" or "/" to clear search
  if (trimmed.startsWith('/')) {
    const q = trimmed.slice(1).trim();
    return {
      kind: 'filter',
      search: q,
      label: q ? `ค้นหา "${q}" ในตาราง` : 'ล้างคำค้นหาในตาราง',
    };
  }

  // Group filter command: "gr <name>", "gr all" / "gr clear" / "gr *"
  if (/^(?:gr|grp)(?:\s+(.*))?$/i.test(trimmed)) {
    const rawArg = (trimmed.replace(/^(?:gr|grp)/i, '') || '').trim();
    const argLower = rawArg.toLowerCase();
    const availableGroups = template
      ? [...new Set(template.items.map((it) => it.g).filter(Boolean))].sort()
      : [];

    if (!rawArg) {
      const sample = availableGroups.slice(0, 6).join(', ');
      return {
        kind: 'error',
        part: 'syntax',
        message: availableGroups.length
          ? `Use "gr <name>" or "gr all" — Groups (${availableGroups.length}): ${sample}${availableGroups.length > 6 ? ', ...' : ''}`
          : 'No groups found in active template.',
      };
    }

    if (argLower === 'all' || argLower === 'clear' || argLower === '*' || argLower === '0') {
      return {
        kind: 'filter',
        group: '',
        label: 'Group filter cleared (All Groups)',
      };
    }

    const exact = availableGroups.find((g) => g.toLowerCase() === argLower);
    const matched = exact || availableGroups.find((g) => g.toLowerCase().includes(argLower));
    if (matched) {
      return {
        kind: 'filter',
        group: matched,
        label: `Group filter: ${matched}`,
      };
    }

    return {
      kind: 'error',
      part: 'product',
      message: `Group "${rawArg}" not found — try: ${availableGroups.slice(0, 5).join(', ') || 'gr all'}`,
    };
  }

  // Quick filter flags: "f all", "f m", "f o"
  if (/^f(\s+\S+)?$/i.test(trimmed)) {
    const arg = (trimmed.split(/\s+/)[1] || '').toLowerCase();
    if (arg === 'all' || arg === 'clear' || arg === '0' || arg === '') {
      return { kind: 'filter', reset: true, label: 'ล้างตัวกรองทั้งหมด (แสดงทุกรายการ)' };
    }
    if (arg === 'm' || arg === 'mult' || arg === 'invalid') {
      return { kind: 'filter', onlyInvalid: true, onlyOrdered: false, label: 'กรองเฉพาะรายการที่ Multiple ผิด' };
    }
    if (arg === 'o' || arg === 'ord' || arg === 'ordered') {
      return { kind: 'filter', onlyOrdered: true, onlyInvalid: false, label: 'กรองเฉพาะรายการที่สั่งแล้ว (> 0)' };
    }
    return {
      kind: 'error',
      part: 'syntax',
      message: `ไม่รู้จักตัวกรอง "f ${arg}" — ใช้ f m (Multiple ผิด), f o (เฉพาะที่สั่ง) หรือ f all (ล้างตัวกรอง)`,
    };
  }

  if (!template) {
    return { kind: 'error', part: 'syntax', message: 'ยังไม่ได้โหลดไฟล์ Template' };
  }

  // 1.5 Advanced cryptic shortcuts (cp day, clr all, fw fill-week, multi-line range/list)
  if (!trimmed.includes(';')) {
    const adv = parseAdvancedShortcut(trimmed, template);
    if (adv) return adv;
  }

  // 2. Batch or single order commands separated by ";"
  const segments = trimmed
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  if (segments.length === 0) return { kind: 'empty' };

  if (segments.length === 1) {
    const res = parseSingleOrderSegment(segments[0], template, forcedSkuCode);
    if (!res.ok) {
      if (res.kind === 'ambiguous') {
        return {
          kind: 'ambiguous',
          query: res.query,
          matches: res.matches,
          qty: res.qty,
          dayIndices: res.dayIndices,
        };
      }
      return { kind: 'error', part: res.part, message: res.message };
    }
    return {
      kind: 'apply',
      item: res.op.item,
      qty: res.op.qty,
      dayIndices: res.op.dayIndices,
      multipleWarning: res.op.multipleWarning,
      previewTotal: res.op.previewTotal,
      operations: [res.op],
    };
  }

  // Multi-command batch mode
  const operations: ApplyOperation[] = [];
  const simulatedQtyBySku = new Map<string, number[]>();

  for (let i = 0; i < segments.length; i++) {
    const res = parseSingleOrderSegment(segments[i], template, undefined, simulatedQtyBySku);
    if (!res.ok) {
      if (res.kind === 'ambiguous') {
        return {
          kind: 'error',
          part: 'product',
          message: `[คำสั่งที่ ${i + 1}] "${res.query}" ตรงหลายรายการ — ในโหมดหลายคำสั่งกรุณาระบุ #Line เช่น #${res.matches[0].l}`,
        };
      }
      return {
        kind: 'error',
        part: res.part,
        message: `[คำสั่งที่ ${i + 1}] ${res.message}`,
      };
    }
    operations.push(res.op);
  }

  const first = operations[0];
  const anyWarning = operations.find((op) => op.multipleWarning)?.multipleWarning ?? null;
  return {
    kind: 'apply',
    item: first.item,
    qty: first.qty,
    dayIndices: first.dayIndices,
    multipleWarning: anyWarning,
    previewTotal: first.previewTotal,
    operations,
  };
}
