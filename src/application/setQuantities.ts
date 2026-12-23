import type { OrderTemplate } from '../types/order';

export interface QuantityPatch {
  tplId: string;
  skuCode: string;
  dayIdx: number;
  qty: number;
}

/**
 * Single unified use-case for all Qty mutations (grid typing, +/- Mult,
 * Cmd+Enter fill row, clear row, copy prev day, auto-round, presets, Par, and Cryptic commands).
 * Enforces non-negative integer Qty and preserves all D365FO locked metadata untouched.
 */
export function applyQuantityPatches(
  templates: OrderTemplate[],
  patches: QuantityPatch[],
): OrderTemplate[] {
  if (patches.length === 0) return templates;

  const byTpl = new Map<string, Map<string, Map<number, number>>>();
  for (const p of patches) {
    const safeQty = Math.max(0, Math.floor(Number(p.qty) || 0));
    let skuMap = byTpl.get(p.tplId);
    if (!skuMap) {
      skuMap = new Map();
      byTpl.set(p.tplId, skuMap);
    }
    let dayMap = skuMap.get(p.skuCode);
    if (!dayMap) {
      dayMap = new Map();
      skuMap.set(p.skuCode, dayMap);
    }
    dayMap.set(p.dayIdx, safeQty);
  }

  return templates.map((tpl) => {
    const skuMap = byTpl.get(tpl.id);
    if (!skuMap) return tpl;
    return {
      ...tpl,
      items: tpl.items.map((it) => {
        const dayMap = skuMap.get(it.c);
        if (!dayMap) return it;
        const nextQ = [...it.q];
        dayMap.forEach((val, dayIdx) => {
          if (dayIdx >= 0 && dayIdx < tpl.days.length) {
            nextQ[dayIdx] = val;
          }
        });
        return { ...it, q: nextQ };
      }),
    };
  });
}
