import type { OrderItem, OrderTemplate } from '../types/order';
import { itemTotal } from '../utils/orderMath';
import { getMultipleWarningMessage } from '../validators/cellRules';

export type CommandErrorPart = 'syntax' | 'product' | 'qty' | 'days';

export type ParsedCommandResult =
  | { kind: 'empty' }
  | { kind: 'export' }
  | {
      kind: 'apply';
      item: OrderItem;
      qty: number;
      dayIndices: number[];
      multipleWarning: string | null;
      previewTotal: number;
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
 * - "all" -> [0, 1, ..., dayCount - 1]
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

/**
 * Pure parser for Cryptic command mode:
 * - "x" (or Thai "ป") -> open export review modal
 * - "<product> <qty> <days>" where <product> accepts:
 *   1. Explicit line number: "#5" (matches Line 5 directly, zero ambiguity)
 *   2. Exact SKU code: "TL000022"
 *   3. Line number OR SKU suffix: "5" (Line 5), "22" (ends with 22)
 * Searches ONLY inside the active template and never guesses on ambiguous matches.
 */
export function parseCommand(
  rawInput: string,
  template: OrderTemplate | null,
  forcedSkuCode?: string,
): ParsedCommandResult {
  const trimmed = rawInput.trim();
  if (!trimmed) return { kind: 'empty' };

  const lowerTrimmed = trimmed.toLowerCase();
  if (lowerTrimmed === 'x' || lowerTrimmed === 'ป') {
    return { kind: 'export' };
  }

  if (!template) {
    return { kind: 'error', part: 'syntax', message: 'ยังไม่ได้โหลดไฟล์ Template' };
  }

  const rawTokens = trimmed.split(/\s+/);
  if (rawTokens.length < 3) {
    return {
      kind: 'error',
      part: 'syntax',
      message: 'รูปแบบคำสั่งไม่ครบ: ใช้ "<เลขแถวหรือรหัส> <จำนวน> <วัน>" เช่น 5 10 all, #5 10 all หรือ 22 20 all',
    };
  }

  const productToken = rawTokens[0];
  const qtyToken = rawTokens[1];
  const dayToken = rawTokens.slice(2).join(' ');
  const normalizedDayToken = normalizeDayToken(dayToken);
  if (/\s/.test(normalizedDayToken)) {
    return {
      kind: 'error',
      part: 'syntax',
      message: 'รูปแบบคำสั่งเกินจำนวนส่วนที่กำหนด: ใช้ "<เลขแถวหรือรหัส> <จำนวน> <วัน>" เช่น 24 10 2,4,6',
    };
  }

  // Validate qty first (must be integer >= 0)
  if (!/^\d+$/.test(qtyToken)) {
    return {
      kind: 'error',
      part: 'qty',
      message: `จำนวน "${qtyToken}" ไม่ถูกต้อง — ต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป`,
    };
  }
  const qty = parseInt(qtyToken, 10);

  // Validate day selector
  const dayRes = parseDaySelector(normalizedDayToken, template.days.length);
  if (!dayRes.ok) {
    return { kind: 'error', part: 'days', message: dayRes.message };
  }

  // Resolve product strictly within active template
  let matchedItem: OrderItem | undefined;
  if (forcedSkuCode) {
    matchedItem = template.items.find((it) => it.c === forcedSkuCode);
  }

  if (!matchedItem) {
    // 1. Explicit Line prefix: "#5" matches Line 5 strictly without suffix ambiguity
    if (/^#\d+$/.test(productToken)) {
      const lineNo = parseInt(productToken.slice(1), 10);
      const lineItem = template.items.find((it) => Number(it.l) === lineNo);
      if (!lineItem) {
        return {
          kind: 'error',
          part: 'product',
          message: `ไม่พบแถว Line #${lineNo} ใน Template ${template.id}`,
        };
      }
      matchedItem = lineItem;
    } else {
      const qLower = productToken.toLowerCase();
      // 2. Exact SKU code match
      const exact = template.items.find((it) => it.c.toLowerCase() === qLower);
      if (exact) {
        matchedItem = exact;
      } else {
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
          return {
            kind: 'error',
            part: 'product',
            message: `ไม่พบแถวหรือรหัสสินค้า "${productToken}" ใน Template ${template.id}`,
          };
        }
        if (candidates.length > 1) {
          return {
            kind: 'ambiguous',
            query: productToken,
            matches: candidates,
            qty,
            dayIndices: dayRes.indices,
          };
        }
        matchedItem = candidates[0];
      }
    }
  }

  const simulatedQ = [...matchedItem.q];
  dayRes.indices.forEach((dIdx) => {
    simulatedQ[dIdx] = qty;
  });
  const previewTotal = itemTotal({ ...matchedItem, q: simulatedQ });
  const multipleWarning = getMultipleWarningMessage(qty, matchedItem.m);

  return {
    kind: 'apply',
    item: matchedItem,
    qty,
    dayIndices: dayRes.indices,
    multipleWarning,
    previewTotal,
  };
}
