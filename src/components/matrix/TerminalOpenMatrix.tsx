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
      <mark className="bg-amber-400 text-black font-bold px-0.5 rounded-none">
        {text.slice(idx, idx + q.length)}
      </mark>
      {text.slice(idx + q.length)}
    </>
  );
}

/** Formats line number as Amadeus-style zero-padded index (01, 02, ... 10). */
function padLine(n: number | string): string {
  const num = Number(n);
  if (Number.isNaN(num)) return String(n);
  return num < 10 ? `0${num}` : String(num);
}

/** Returns compact 2-character uppercase Group code for rapid scanning. */
function shortGroup(g?: string): string {
  const clean = (g || '').trim();
  return clean ? clean.slice(0, 2).toUpperCase() : '';
}

/** Trims Promo / Note down to only essential short text so other columns stay roomy. */
function compactPromoNote(p?: string, n?: string): { primary: string; full: string } {
  const promo = (p || '').replace(/\s+/g, ' ').trim();
  const note = (n || '').replace(/\s+/g, ' ').trim();
  const full = [promo, note].filter(Boolean).join(' · ');
  if (!full) return { primary: '', full: '' };
  const base = promo || note;
  const maxLen = 18;
  const primary = base.length > maxLen ? `${base.slice(0, maxLen).trim()}…` : base;
  return { primary, full };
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
  const slotCount = Math.max(7, dayCount);
  const emptyDaySlots = Math.max(0, slotCount - dayCount);
  const hasSelection = cmdPreviewSkuSet.size > 0;
  // Exact real ExportSO Excel column order with fixed 7-day slot lock
  const gridTemplate = `44px 88px 340px 46px 140px 48px repeat(${slotCount}, 62px) 72px`;

  const firstDate = headerTpl.days[0]?.date ? headerTpl.days[0].date.slice(0, 5) : '';
  const lastDate = headerTpl.days[dayCount - 1]?.date ? headerTpl.days[dayCount - 1].date.slice(0, 5) : '';
  const dateSpan = firstDate && lastDate ? `${firstDate}-${lastDate}` : '--/--';
  const orderedCount = entries.filter(({ it }) => itemTotal(it) > 0).length;

  return (
    <div className="terminal-mouse-lock flex-1 min-h-0 flex flex-col bg-[#000000] select-none font-mono overflow-hidden">
      {/* Open Terminal Matrix — zero nested outer boxes, single-axis hairlines only */}
      <div className="flex-1 min-h-0 flex flex-col overflow-x-auto overflow-y-hidden px-4 no-scrollbar">
        <div className="w-fit min-w-full flex-1 min-h-0 flex flex-col">
          {/* Pinned Column Ruler */}
          <div
            className="shrink-0 h-[40px] grid items-center gap-x-2.5 border-b border-[#1c1c1c] text-[11px] uppercase text-[#a3a3a3]"
            style={{ gridTemplateColumns: gridTemplate }}
          >
            <div className="text-center">LN</div>
            <div>Code</div>
            <div>Description</div>
            <div className="text-center">GR</div>
            <div>Promo/Note</div>
            <div className="text-right">Mult</div>
            {headerTpl.days.map((d, idx) => {
              const isCmdCol = cmdPreviewDaySet.has(idx);
              const weekday = getThaiWeekdayShort(d.date);
              const isWeekend = weekday === 'SAT' || weekday === 'SUN';
              return (
                <div
                  key={idx}
                  className={`flex flex-col items-center justify-center py-0.5 rounded-none leading-tight ${
                    isCmdCol ? 'bg-emerald-400 text-black font-bold' : isWeekend ? 'bg-[#141414] text-[#a3a3a3]' : 'text-[#a3a3a3]'
                  }`}
                >
                  <span>
                    {idx + 1}
                    {weekday ? ` ${weekday}` : ''}
                  </span>
                  <span className={`tabular-nums text-[11px] ${isCmdCol ? 'text-black/75' : 'text-[#a3a3a3]'}`}>
                    {d.date ? d.date.slice(0, 5) : `D${idx + 1}`}
                  </span>
                </div>
              );
            })}
            {Array.from({ length: emptyDaySlots }).map((_, sIdx) => (
              <div key={`empty-h-${sIdx}`} aria-hidden="true" />
            ))}
            <div className="text-right pr-1">Total</div>
          </div>

          {/* Dedicated vertical scroll area — zero scrollbars, Arrow Keys only */}
          <div data-order-table-scroll="true" className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden py-1 space-y-[2px] no-scrollbar">
            {entries.map(({ tpl, it }) => {
              const total = itemTotal(it);
              const isTargetRow = tpl.id === activeTemplateId && cmdPreviewSkuSet.has(it.c);
              const isDimmed = hasSelection && !isTargetRow;
              const bad = itemHasInvalidMult(it);
              const grp = shortGroup(it.g);
              const noteInfo = compactPromoNote(it.p, it.n);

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
                  className={`h-[34px] grid items-center gap-x-2.5 rounded-none border-b border-[#171717] ${
                    isTargetRow
                      ? 'bg-[#121212] shadow-[inset_2px_0_0_#ffffff]'
                      : isDimmed
                        ? 'opacity-30'
                        : 'opacity-100'
                  }`}
                >
                  {/* 1. Line no. */}
                  <div className="flex items-center justify-center">
                    <span
                      className={`inline-flex items-center justify-center min-w-[28px] px-1.5 py-0.5 rounded-none text-[12.5px] leading-none tabular-nums ${
                        isTargetRow
                          ? 'bg-white text-black font-bold'
                          : total > 0
                            ? 'text-white font-semibold'
                            : 'text-[#a3a3a3]'
                      }`}
                    >
                      {isTargetRow ? padLine(it.l) : <HighlightText text={padLine(it.l)} query={cmdPreviewQuery} />}
                    </span>
                  </div>

                  {/* 2. Code (SKU) */}
                  <div className="text-[12px] text-[#a3a3a3] tabular-nums truncate">
                    <HighlightText text={it.c} query={cmdPreviewQuery} />
                  </div>

                  {/* 3. Description */}
                  <div
                    title={it.d}
                    className={`text-[13.5px] font-sans truncate ${
                      isTargetRow || total > 0 ? 'text-white font-semibold' : 'text-[#e0e0e0]'
                    }`}
                  >
                    <HighlightText text={it.d} query={cmdPreviewQuery} />
                  </div>

                  {/* 4. Groups (2-char uppercase, clean borderless text) */}
                  <div className="text-center text-[12px] font-bold">
                    {grp ? (
                      <span title={it.g} className={isTargetRow ? 'text-sky-200' : 'text-sky-300/75'}>
                        <HighlightText text={grp} query={cmdPreviewQuery} />
                      </span>
                    ) : (
                      <span className="text-[#2f2f2f]">··</span>
                    )}
                  </div>

                  {/* 5. Promo / Note */}
                  <div
                    title={noteInfo.full}
                    className={`text-[12px] font-sans truncate ${
                      it.p ? 'text-[#bdbdbd] font-medium' : 'text-[#a3a3a3]'
                    }`}
                  >
                    {noteInfo.primary}
                  </div>

                  {/* 6. Multiple Qty */}
                  <div className="text-right text-[12.5px] tabular-nums text-[#a3a3a3]">
                    {it.m}
                  </div>

                  {/* 7. Day Qty Columns */}
                  {headerTpl.days.map((_, colIdx) => {
                    const v = Number(it.q[colIdx]) || 0;
                    const cellKey = `${tpl.id}-${it.c}-${colIdx}`;
                    const pKey = `${it.c}-${colIdx}`;
                    const hasPreviewVal = isTargetRow && pKey in cmdPreviewValues;
                    const displayVal = hasPreviewVal ? cmdPreviewValues[pKey] : v;
                    const isFlash = cmdFlashSet.has(cellKey);
                    const isTargetCol = cmdPreviewDaySet.has(colIdx);
                    const isTargetCell = isTargetRow && isTargetCol;
                    const weekday = getThaiWeekdayShort(headerTpl.days[colIdx].date);
                    const isWeekend = weekday === 'SAT' || weekday === 'SUN';
                    const cellBad = displayVal > 0 && it.m > 1 && displayVal % it.m !== 0;

                    return (
                      <div key={colIdx} className={`h-full flex items-center justify-center ${isWeekend ? 'bg-[#0f0f0f]' : ''}`}>
                        <span
                          className={`min-w-[46px] h-[24px] px-1.5 inline-flex items-center justify-center rounded-none text-[13.5px] tabular-nums ${
                            isFlash
                              ? 'bg-white text-black font-bold'
                              : isTargetCell
                                ? 'bg-white text-black font-bold'
                                : cellBad
                                  ? 'border border-dashed border-white text-white font-bold'
                                  : v > 0
                                    ? isTargetCol
                                      ? 'bg-[#242424] text-white font-bold'
                                      : 'bg-[#171717] text-white font-bold'
                                    : isTargetCol
                                      ? 'bg-[#0e0e0e] text-[#a3a3a3]'
                                      : 'text-[#5c5c5c]'
                          }`}
                        >
                          {displayVal === 0 && !isTargetCell ? '·' : `${displayVal.toLocaleString()}${cellBad ? '!' : ''}`}
                        </span>
                      </div>
                    );
                  })}
                  {Array.from({ length: emptyDaySlots }).map((_, sIdx) => (
                    <div key={`empty-c-${sIdx}`} aria-hidden="true" />
                  ))}

                  {/* 8. Total */}
                  <div
                    className={`text-right text-[13.5px] tabular-nums pr-1 ${
                      showPreviewTotal
                        ? 'text-emerald-300 font-bold'
                        : bad
                          ? 'text-amber-300 font-bold underline decoration-dashed'
                          : total > 0
                            ? 'text-emerald-400 font-bold'
                            : 'text-[#5c5c5c]'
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
              <div className="py-16 text-center text-sm text-[#a3a3a3]">
                NO MATCH FOUND · Check query or press ESC to clear filter
              </div>
            )}
          </div>

          {/* Pinned Clean Terminal Footer */}
          <div className="shrink-0 bg-[#000000] border-t border-[#1c1c1c] z-20">
            <div
              className="h-[36px] grid items-center gap-x-2.5 text-[13px]"
              style={{ gridTemplateColumns: gridTemplate }}
            >
              <div className="text-center text-[11px] text-[#a3a3a3]">TOT</div>
              <div className="text-[#a3a3a3] text-[12px]">{entries.length} LINES</div>
              <div />
              <div />
              <div />
              <div />
              {footerByDay.map((v, idx) => (
                <div
                  key={idx}
                  className={`text-center tabular-nums ${v > 0 ? 'text-[#ededed] font-bold' : 'text-[#5c5c5c]'}`}
                >
                  {v === 0 ? '·' : v.toLocaleString()}
                </div>
              ))}
              {Array.from({ length: emptyDaySlots }).map((_, sIdx) => (
                <div key={`empty-f-${sIdx}`} aria-hidden="true" />
              ))}
              <div className="flex justify-end pr-0.5">
                <span
                  className={`px-2 py-0.5 rounded-none tabular-nums font-bold ${
                    footerGrand > 0 ? 'bg-emerald-400 text-black' : 'text-[#525252]'
                  }`}
                >
                  {footerGrand.toLocaleString()}
                </span>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
