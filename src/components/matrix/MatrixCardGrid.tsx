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
    <div className="flex-1 min-h-0 overflow-auto p-2.5 space-y-2.5 scrollbar-thin bg-[#f7f8fa]">
      <div className="sticky top-0 z-10 flex items-center gap-1.5 overflow-x-auto pb-2 bg-[#ffffff]/95 border-b border-[#e5e5e5] backdrop-blur-sm">
        <span className="text-[11px] text-[#64748b] whitespace-nowrap mr-1">Day:</span>
        {headerTpl.days.map((d, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => onSelectCardDay(idx)}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap border transition ${
              cardDayIdx === idx
                ? 'bg-[#4495d4] text-[#ffffff] border-[#4495d4]'
                : 'bg-[#ffffff] border-[#e5e5e5] text-[#475569] hover:border-[#4495d4]'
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
              className={`rounded-xl border p-3 transition ${
                cellBad
                  ? 'border-dashed border-[#de5833] bg-[#de5833]/5'
                  : qty > 0
                    ? 'border-[#5b9e4d]/50 bg-[#5b9e4d]/5'
                    : 'border-[#e5e5e5] bg-[#ffffff]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#64748b]">
                    {isGlobal && (
                      <span className="px-1.5 py-0.5 rounded bg-[#eef5fb] text-[#4495d4] font-semibold">{tpl.id}</span>
                    )}
                    <span>{it.c}</span>
                    <span>· Mult {step}</span>
                  </div>
                  <div className="text-xs font-semibold text-[#111827] mt-0.5 leading-snug">
                    {it.d}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[11px] text-[#94a3b8]">Weekly Total</div>
                  <div
                    className={`text-sm font-bold tabular-nums ${
                      total > 0 ? 'text-[#5b9e4d]' : 'text-[#94a3b8]'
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
                    className="w-9 h-9 rounded-lg border border-[#e5e5e5] bg-[#ffffff] hover:bg-[#f5f9fd] hover:border-[#4495d4] text-[#111827] inline-flex items-center justify-center"
                    aria-label="Decrease quantity"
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
                    className="w-9 h-9 rounded-lg bg-[#5b9e4d] hover:bg-[#4e8a41] text-[#ffffff] inline-flex items-center justify-center"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onFillRowWeek(tpl.id, it.c)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#f4f6f8] border border-[#e5e5e5] hover:bg-[#eef5fb] hover:border-[#4495d4] text-[#111827] text-[11px] font-medium"
                >
                  Fill Week
                </button>
              </div>
            </div>
          );
        })}
      </div>
      {slice.length === 0 && (
        <div className="py-12 text-center text-sm text-[#64748b]">No items match your search filter.</div>
      )}
    </div>
  );
}
