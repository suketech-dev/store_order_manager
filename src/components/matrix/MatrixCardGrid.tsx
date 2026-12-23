import { Minus, Plus } from 'lucide-react';
import type { QuantityPatch } from '../../application/setQuantities';
import type { OrderItem, OrderTemplate } from '../../types/order';
import { itemTotal } from '../../utils/orderMath';

interface MatrixCardGridProps {
  headerTpl: OrderTemplate;
  slice: { tpl: OrderTemplate; it: OrderItem }[];
  isGlobal: boolean;
  cardDayIdx: number;
  onSelectCardDay: (idx: number) => void;
  onSetQuantities: (patches: QuantityPatch[], opts?: { recordHistory?: boolean; toastMessage?: string }) => void;
  onFillRowWeek: (tplId: string, skuCode: string) => void;
  onCommitSingleCellEdit: (tplId: string, skuCode: string, dayIdx: number, qty: number, cellKey: string) => void;
  onResetCellUndoRef: () => void;
  onAllowDigitsOnlyKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  sanitizeDigits: (raw: string) => number;
}

export function MatrixCardGrid({
  headerTpl,
  slice,
  isGlobal,
  cardDayIdx,
  onSelectCardDay,
  onSetQuantities,
  onFillRowWeek,
  onCommitSingleCellEdit,
  onResetCellUndoRef,
  onAllowDigitsOnlyKeyDown,
  sanitizeDigits,
}: MatrixCardGridProps) {
  return (
    <div className="flex-1 min-h-0 overflow-auto p-2.5 space-y-2.5 scrollbar-thin">
      <div className="sticky top-0 z-10 flex items-center gap-1.5 overflow-x-auto pb-2 bg-white/95 dark:bg-[#131b26]/95 backdrop-blur-sm">
        <span className="text-[11px] text-zinc-500 whitespace-nowrap mr-1">วันส่ง:</span>
        {headerTpl.days.map((d, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => onSelectCardDay(idx)}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap border transition ${
              cardDayIdx === idx
                ? 'bg-teal-700 text-white border-teal-700'
                : 'bg-zinc-50 dark:bg-slate-900 border-zinc-200 dark:border-slate-700 text-zinc-700 dark:text-zinc-300'
            }`}
          >
            {d.date ? d.date.slice(0, 5) : `D${idx + 1}`}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {slice.map(({ tpl, it }) => {
          const safeDay = Math.min(cardDayIdx, Math.max(0, tpl.days.length - 1));
          const step = Math.max(1, Number(it.m) || 1);
          const qty = Number(it.q[safeDay]) || 0;
          const total = itemTotal(it);
          const cellBad = qty > 0 && step > 1 && qty % step !== 0;
          const cardCellKey = `card-${tpl.id}-${it.c}-${safeDay}`;
          return (
            <div
              key={`${tpl.id}-${it.c}-card`}
              className={`rounded-xl border p-3 bg-white dark:bg-slate-900/60 transition ${
                cellBad
                  ? 'border-amber-400 bg-amber-50/40 dark:bg-amber-950/20'
                  : qty > 0
                    ? 'border-teal-300 dark:border-teal-700 bg-teal-50/30 dark:bg-teal-950/15'
                    : 'border-zinc-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] font-mono text-zinc-500">
                    {isGlobal && (
                      <span className="px-1.5 py-0.5 rounded bg-sky-100 text-sky-800 font-semibold">{tpl.id}</span>
                    )}
                    <span>{it.c}</span>
                    <span>· Mult {step}</span>
                  </div>
                  <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5 leading-snug">
                    {it.d}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[10px] text-zinc-400">รวมสัปดาห์</div>
                  <div
                    className={`text-sm font-bold tabular-nums ${
                      total > 0 ? 'text-teal-700 dark:text-teal-400' : 'text-zinc-400'
                    }`}
                  >
                    {total.toLocaleString()}
                  </div>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onSetQuantities([{ tplId: tpl.id, skuCode: it.c, dayIdx: safeDay, qty: Math.max(0, qty - step) }], {
                        recordHistory: true,
                      })
                    }
                    className="w-9 h-9 rounded-lg border border-zinc-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-zinc-100 inline-flex items-center justify-center"
                    aria-label="ลดจำนวน"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="off"
                    value={qty === 0 ? '' : String(qty)}
                    placeholder="0"
                    onFocus={(e) => {
                      onResetCellUndoRef();
                      e.currentTarget.select();
                    }}
                    onKeyDown={onAllowDigitsOnlyKeyDown}
                    onChange={(e) =>
                      onCommitSingleCellEdit(tpl.id, it.c, safeDay, sanitizeDigits(e.target.value), cardCellKey)
                    }
                    className={`qty-input h-9 text-sm font-semibold ${
                      cellBad ? 'invalid-mult' : qty > 0 ? 'has-value' : ''
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onSetQuantities([{ tplId: tpl.id, skuCode: it.c, dayIdx: safeDay, qty: qty + step }], {
                        recordHistory: true,
                      })
                    }
                    className="w-9 h-9 rounded-lg bg-teal-700 hover:bg-teal-800 text-white inline-flex items-center justify-center"
                    aria-label="เพิ่มจำนวน"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onFillRowWeek(tpl.id, it.c)}
                  className="px-2.5 py-1.5 rounded-lg bg-zinc-100 dark:bg-slate-800 hover:bg-teal-100 text-[11px] font-medium"
                >
                  เติมทั้งสัปดาห์
                </button>
              </div>
            </div>
          );
        })}
      </div>
      {slice.length === 0 && (
        <div className="py-12 text-center text-sm text-zinc-400">ไม่พบรายการที่ตรงกับเงื่อนไขการค้นหา</div>
      )}
    </div>
  );
}
