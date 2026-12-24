import type { OrderItem, OrderTemplate } from '../../types/order';
import { getThaiWeekdayShort } from '../../domain/dateLabel';
import { itemHasInvalidMult, itemTotal } from '../../utils/orderMath';

interface TerminalOpenMatrixProps {
  headerTpl: OrderTemplate;
  entries: { tpl: OrderTemplate; it: OrderItem }[];
  activeTemplateId: string;
  cmdPreviewSkuSet: Set<string>;
  cmdPreviewDaySet: Set<number>;
  cmdPreviewQuery: string;
  cmdPreviewValues: Record<string, number>;
  cmdFlashSet: Set<string>;
  footerByDay: number[];
  footerGrand: number;
}

/** Highlights matching substring character-by-character in pure monochrome inversion. */
function HighlightText({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const lowerText = text.toLowerCase();
  const lowerQ = q.toLowerCase();
  const idx = lowerText.indexOf(lowerQ);
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-white text-black font-bold px-0.5 rounded-[2px]">
        {text.slice(idx, idx + q.length)}
      </mark>
      {text.slice(idx + q.length)}
    </>
  );
}

export function TerminalOpenMatrix({
  headerTpl,
  entries,
  activeTemplateId,
  cmdPreviewSkuSet,
  cmdPreviewDaySet,
  cmdPreviewQuery,
  cmdPreviewValues,
  cmdFlashSet,
  footerByDay,
  footerGrand,
}: TerminalOpenMatrixProps) {
  const dayCount = headerTpl.days.length;
  const hasSelection = cmdPreviewSkuSet.size > 0;
  const gridTemplate = `36px minmax(200px, 1.8fr) minmax(110px, 1fr) 40px repeat(${dayCount}, 56px) 58px`;

  return (
    <div className="terminal-mouse-lock flex-1 min-h-0 flex flex-col bg-[#000000] select-none">
      <div data-order-table-scroll="true" className="flex-1 min-h-0 overflow-auto px-4 sm:px-6 pb-3 scrollbar-thin">
        <div className="min-w-[820px]">
          {/* Open borderless column labels */}
          <div
            className="sticky top-0 z-20 grid items-center gap-x-2 py-2.5 bg-[#000000] text-[10px] font-mono uppercase tracking-wider text-[#5a5a5a]"
            style={{ gridTemplateColumns: gridTemplate }}
          >
            <div className="text-center">#</div>
            <div>Product</div>
            <div>Note</div>
            <div className="text-right">M</div>
            {headerTpl.days.map((d, idx) => {
              const isCmdCol = cmdPreviewDaySet.has(idx);
              const weekday = getThaiWeekdayShort(d.date);
              return (
                <div
                  key={idx}
                  className={`flex flex-col items-center justify-center py-1 rounded-md transition-colors leading-tight ${
                    isCmdCol ? 'bg-white text-black font-bold' : 'text-[#6a6a6a]'
                  }`}
                >
                  <span>
                    #{idx + 1}
                    {weekday ? ` ${weekday}` : ''}
                  </span>
                  <span className={`tabular-nums text-[10px] ${isCmdCol ? 'text-black/75' : 'text-[#525252]'}`}>
                    {d.date ? d.date.slice(0, 5) : `D${idx + 1}`}
                  </span>
                </div>
              );
            })}
            <div className="text-right">Total</div>
          </div>

          {/* Open floating rows — zero table gridlines */}
          <div className="space-y-0.5 py-1">
            {entries.map(({ tpl, it }) => {
              const total = itemTotal(it);
              const isTargetRow = tpl.id === activeTemplateId && cmdPreviewSkuSet.has(it.c);
              const isDimmed = hasSelection && !isTargetRow;
              const bad = itemHasInvalidMult(it);

              // Compute live preview row total when preview values target this row
              let previewRowTotal = total;
              if (isTargetRow) {
                previewRowTotal = it.q.reduce((sum, rawQ, dIdx) => {
                  const pKey = `${it.c}-${dIdx}`;
                  const qVal = pKey in cmdPreviewValues ? cmdPreviewValues[pKey] : Number(rawQ) || 0;
                  return sum + qVal;
                }, 0);
              }
              const showPreviewTotal = isTargetRow && previewRowTotal !== total;

              return (
                <div
                  key={`${tpl.id}-${it.c}`}
                  data-sku={it.c}
                  style={{ gridTemplateColumns: gridTemplate }}
                  className={`grid items-center gap-x-2 min-h-[34px] px-1 rounded-lg transition-all duration-150 ${
                    isTargetRow
                      ? 'bg-[#121212] shadow-[inset_2px_0_0_#ffffff]'
                      : isDimmed
                        ? 'opacity-35'
                        : 'opacity-100'
                  }`}
                >
                  {/* Line No */}
                  <div
                    className={`text-center font-mono text-[11px] tabular-nums ${
                      isTargetRow
                        ? 'text-white font-bold'
                        : total > 0
                          ? 'text-white font-semibold'
                          : 'text-[#525252]'
                    }`}
                  >
                    <HighlightText text={String(it.l)} query={cmdPreviewQuery} />
                  </div>

                  {/* SKU + Product Name */}
                  <div className="flex items-baseline gap-2.5 min-w-0">
                    <span className="font-mono text-[11px] text-[#666666] w-[66px] shrink-0 tabular-nums">
                      <HighlightText text={it.c} query={cmdPreviewQuery} />
                    </span>
                    <span
                      title={it.d}
                      className={`text-[13px] truncate ${
                        isTargetRow || total > 0 ? 'text-white font-semibold' : 'text-[#d4d4d4]'
                      }`}
                    >
                      <HighlightText text={it.d} query={cmdPreviewQuery} />
                    </span>
                  </div>

                  {/* Note / Promo */}
                  <div
                    title={[it.p, it.n].filter(Boolean).join(' · ') || ''}
                    className="text-[11px] text-[#666666] truncate"
                  >
                    {it.p ? (
                      <>
                        <span className="text-[#b8b8b8] font-medium">{it.p}</span>
                        {it.n ? ` · ${it.n}` : ''}
                      </>
                    ) : (
                      it.n || ''
                    )}
                  </div>

                  {/* Mult */}
                  <div className="text-right font-mono text-[11px] tabular-nums text-[#5a5a5a]">
                    {it.m}
                  </div>

                  {/* 7-Day Floating Matrix Values */}
                  {headerTpl.days.map((_, colIdx) => {
                    const v = Number(it.q[colIdx]) || 0;
                    const cellKey = `${tpl.id}-${it.c}-${colIdx}`;
                    const pKey = `${it.c}-${colIdx}`;
                    const hasPreviewVal = isTargetRow && pKey in cmdPreviewValues;
                    const displayVal = hasPreviewVal ? cmdPreviewValues[pKey] : v;
                    const isFlash = cmdFlashSet.has(cellKey);
                    const isTargetCell = isTargetRow && cmdPreviewDaySet.has(colIdx);
                    const cellBad = displayVal > 0 && it.m > 1 && displayVal % it.m !== 0;

                    return (
                      <div key={colIdx} className="flex items-center justify-center">
                        <span
                          className={`min-w-[44px] h-[24px] px-1.5 inline-flex items-center justify-center rounded-md font-mono text-[12px] tabular-nums transition-all duration-150 ${
                            isFlash
                              ? 'bg-white text-black font-bold scale-105'
                              : isTargetCell
                                ? 'bg-white text-black font-bold'
                                : cellBad
                                  ? 'border border-dashed border-white text-white font-bold'
                                  : v > 0
                                    ? 'bg-[#1a1a1a] text-white font-semibold'
                                    : 'text-[#2b2b2b]'
                          }`}
                        >
                          {displayVal === 0 && !isTargetCell ? '·' : displayVal.toLocaleString()}
                        </span>
                      </div>
                    );
                  })}

                  {/* Row Total */}
                  <div
                    className={`text-right font-mono text-[12px] tabular-nums pr-1 ${
                      showPreviewTotal
                        ? 'text-white font-bold'
                        : bad
                          ? 'text-white font-bold underline decoration-dashed'
                          : total > 0
                            ? 'text-white font-semibold'
                            : 'text-[#2b2b2b]'
                    }`}
                  >
                    {showPreviewTotal
                      ? previewRowTotal.toLocaleString()
                      : total === 0
                        ? '·'
                        : total.toLocaleString()}
                  </div>
                </div>
              );
            })}

            {entries.length === 0 && (
              <div className="py-16 text-center font-mono text-xs text-[#525252]">
                ไม่พบรายการที่ตรงกับเงื่อนไขการค้นหา
              </div>
            )}
          </div>

          {/* Airy floating summary row (no box) */}
          <div
            className="sticky bottom-0 z-10 grid items-center gap-x-2 py-2.5 mt-2 border-t border-[#181818] bg-[#000000] text-[12px] font-mono"
            style={{ gridTemplateColumns: gridTemplate }}
          >
            <div />
            <div className="text-[#666666] text-[11px]">{entries.length} รายการ</div>
            <div />
            <div />
            {footerByDay.map((v, idx) => (
              <div
                key={idx}
                className={`text-center tabular-nums ${v > 0 ? 'text-[#d4d4d4] font-semibold' : 'text-[#333333]'}`}
              >
                {v === 0 ? '·' : v.toLocaleString()}
              </div>
            ))}
            <div className="flex justify-end">
              <span
                className={`px-2 py-0.5 rounded-md tabular-nums font-bold ${
                  footerGrand > 0 ? 'bg-white text-black' : 'text-[#444444]'
                }`}
              >
                {footerGrand.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
