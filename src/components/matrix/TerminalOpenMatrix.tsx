import { Columns2, History, SquareSplitHorizontal } from 'lucide-react';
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
  const maxLen = 16;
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
  const hasSelection = cmdPreviewSkuSet.size > 0;
  // LN | GR(2ch) | SKU / Description (generous) | Promo/Note (capped 124px) | M | Days | SUM
  const gridTemplate = `32px 34px minmax(230px, 2.2fr) 124px 36px repeat(${dayCount}, 52px) 56px`;

  const firstDate = headerTpl.days[0]?.date ? headerTpl.days[0].date.slice(0, 5) : '';
  const lastDate = headerTpl.days[dayCount - 1]?.date ? headerTpl.days[dayCount - 1].date.slice(0, 5) : '';
  const dateSpan = firstDate && lastDate ? `${firstDate}-${lastDate}` : '';
  const orderedCount = entries.filter(({ it }) => itemTotal(it) > 0).length;

  return (
    <div className="terminal-mouse-lock flex-1 min-h-0 flex flex-col bg-[#000000] select-none font-mono overflow-hidden">
      {/* Scrollbars removed — navigate cleanly via ↑ / ↓ / ← / → keys */}
      <div className="flex-1 min-h-0 flex flex-col overflow-x-auto overflow-y-hidden px-4 sm:px-5 no-scrollbar">
        <div className="min-w-[820px] flex-1 min-h-0 flex flex-col">
          {/* Pinned Amadeus Command Page — Cryptic Echo & Banner Header */}
          <div className="shrink-0 bg-[#000000] pt-2 pb-1 z-20">
            <div className="flex items-center justify-between px-1 pb-1 text-[11px]">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[#737373] select-none">&gt;</span>
                <span className="text-white font-bold tracking-wide">
                  rt/{headerTpl.id.toLowerCase()}
                </span>
                {cmdPreviewQuery.trim() && (
                  <span className="text-[#a1a1a1] truncate">
                    /{cmdPreviewQuery.trim()}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-[#5a5a5a] shrink-0">
                <span className="hidden sm:inline text-[9.5px] text-[#525252] mr-1">↑↓ เลื่อน</span>
                <History className="w-3.5 h-3.5" aria-hidden="true" />
                <SquareSplitHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="ml-1 px-1.5 py-0.5 rounded-[2px] bg-[#161616] border border-[#2c2c2c] text-[9.5px] font-bold text-[#ededed] tabular-nums">
                  {String(entries.length).padStart(2, '0')}LN
                </span>
              </div>
            </div>

            <div className="px-1 pb-1 text-[10.5px] leading-snug text-[#7a7a7a]">
              <div className="text-[#a1a1a1] tracking-wider">
                --- D365FO LOCK · EXPORT SO ---
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 text-[10.5px] tabular-nums">
                <span className="text-[#d4d4d4] font-semibold">
                  RP/{headerTpl.id}
                </span>
                <span className="text-[#737373] truncate max-w-[300px]">{headerTpl.file}</span>
                <span>ORD {orderedCount}/{entries.length}</span>
                <span>DAYS {dayCount}</span>
                {dateSpan && <span className="text-[#a1a1a1]">{dateSpan}</span>}
              </div>
            </div>

            <div
              className="grid items-center gap-x-2 px-1 py-1 border-b border-[#1c1c1c] text-[10px] uppercase tracking-wider text-[#666666]"
              style={{ gridTemplateColumns: gridTemplate }}
            >
              <div className="text-center">LN</div>
              <div className="text-center">GR</div>
              <div>SKU / Description</div>
              <div>Promo/Note</div>
              <div className="text-right">M</div>
              {headerTpl.days.map((d, idx) => {
                const isCmdCol = cmdPreviewDaySet.has(idx);
                const weekday = getThaiWeekdayShort(d.date);
                return (
                  <div
                    key={idx}
                    className={`flex flex-col items-center justify-center py-0.5 rounded-[2px] transition-colors leading-tight ${
                      isCmdCol ? 'bg-white text-black font-bold' : 'text-[#737373]'
                    }`}
                  >
                    <span>
                      {idx + 1}
                      {weekday ? ` ${weekday}` : ''}
                    </span>
                    <span className={`tabular-nums text-[9.5px] ${isCmdCol ? 'text-black/75' : 'text-[#525252]'}`}>
                      {d.date ? d.date.slice(0, 5) : `D${idx + 1}`}
                    </span>
                  </div>
                );
              })}
              <div className="text-right pr-1">Sum</div>
            </div>
          </div>

          {/* Dedicated vertical scroll area — hidden scrollbar, Arrow Key navigation only */}
          <div data-order-table-scroll="true" className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden py-1 space-y-[1px] no-scrollbar">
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
                  className={`grid items-center gap-x-2 min-h-[28px] px-1 rounded-[2px] transition-all duration-150 ${
                    isTargetRow
                      ? 'bg-[#141414] shadow-[inset_3px_0_0_#ffffff]'
                      : isDimmed
                        ? 'opacity-30'
                        : 'opacity-100'
                  }`}
                >
                  {/* LN */}
                  <div className="flex items-center justify-center">
                    <span
                      className={`inline-flex items-center justify-center min-w-[24px] px-1 py-0.5 rounded-[2px] text-[11px] leading-none tabular-nums transition-colors ${
                        isTargetRow
                          ? 'bg-white text-black font-bold'
                          : total > 0
                            ? 'text-white font-semibold'
                            : 'text-[#5a5a5a]'
                      }`}
                    >
                      {isTargetRow ? padLine(it.l) : <HighlightText text={padLine(it.l)} query={cmdPreviewQuery} />}
                    </span>
                  </div>

                  {/* GR — 2-char compact Group code */}
                  <div className="flex items-center justify-center">
                    {grp ? (
                      <span
                        title={it.g}
                        className={`inline-flex items-center justify-center w-[26px] py-0.5 rounded-[2px] text-[10px] font-bold tracking-wider leading-none ${
                          isTargetRow
                            ? 'bg-[#262626] text-white'
                            : 'bg-[#0f0f0f] text-[#8f8f8f]'
                        }`}
                      >
                        <HighlightText text={grp} query={cmdPreviewQuery} />
                      </span>
                    ) : (
                      <span className="text-[10px] text-[#262626]">··</span>
                    )}
                  </div>

                  {/* SKU + Description */}
                  <div className="flex items-baseline gap-2.5 min-w-0">
                    <span className="text-[11px] text-[#737373] w-[68px] shrink-0 tabular-nums">
                      <HighlightText text={it.c} query={cmdPreviewQuery} />
                    </span>
                    <span
                      title={it.d}
                      className={`text-[12.5px] font-sans truncate ${
                        isTargetRow || total > 0 ? 'text-white font-semibold' : 'text-[#d8d8d8]'
                      }`}
                    >
                      <HighlightText text={it.d} query={cmdPreviewQuery} />
                    </span>
                  </div>

                  {/* Compact Promo / Note (capped 124px, essential text only) */}
                  <div
                    title={noteInfo.full}
                    className={`text-[10.5px] font-sans truncate ${
                      it.p ? 'text-[#bdbdbd] font-medium' : 'text-[#666666]'
                    }`}
                  >
                    {noteInfo.primary}
                  </div>

                  {/* Multiple */}
                  <div className="text-right text-[11px] tabular-nums text-[#666666]">
                    {it.m}
                  </div>

                  {/* 7-Day Grid Cells */}
                  {headerTpl.days.map((_, colIdx) => {
                    const v = Number(it.q[colIdx]) || 0;
                    const cellKey = `${tpl.id}-${it.c}-${colIdx}`;
                    const pKey = `${it.c}-${colIdx}`;
                    const hasPreviewVal = isTargetRow && pKey in cmdPreviewValues;
                    const displayVal = hasPreviewVal ? cmdPreviewValues[pKey] : v;
                    const isFlash = cmdFlashSet.has(cellKey);
                    const isTargetCol = cmdPreviewDaySet.has(colIdx);
                    const isTargetCell = isTargetRow && isTargetCol;
                    const cellBad = displayVal > 0 && it.m > 1 && displayVal % it.m !== 0;

                    return (
                      <div key={colIdx} className="flex items-center justify-center">
                        <span
                          className={`min-w-[40px] h-[20px] px-1 inline-flex items-center justify-center rounded-[2px] text-[12px] tabular-nums transition-all duration-150 ${
                            isFlash
                              ? 'bg-white text-black font-bold'
                              : isTargetCell
                                ? 'bg-white text-black font-bold'
                                : cellBad
                                  ? 'border border-dashed border-white text-white font-bold'
                                  : v > 0
                                    ? isTargetCol
                                      ? 'bg-[#222222] text-white font-bold'
                                      : 'bg-[#171717] text-white font-bold'
                                    : isTargetCol
                                      ? 'bg-[#0f0f0f] text-[#525252]'
                                      : 'text-[#3a3a3a]'
                          }`}
                        >
                          {displayVal === 0 && !isTargetCell ? '·' : displayVal.toLocaleString()}
                        </span>
                      </div>
                    );
                  })}

                  {/* Row Sum */}
                  <div
                    className={`text-right text-[12px] tabular-nums pr-1 ${
                      showPreviewTotal
                        ? 'text-white font-bold'
                        : bad
                          ? 'text-white font-bold underline decoration-dashed'
                          : total > 0
                            ? 'text-white font-bold'
                            : 'text-[#2e2e2e]'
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
              <div className="py-16 text-center text-xs text-[#525252]">
                NO MATCH FOUND · ตรวจสอบคำค้นหาหรือกด ESC เพื่อล้างตัวกรอง
              </div>
            )}
          </div>

          {/* Pinned Amadeus Cryptic Footer Total Strip + ")>" */}
          <div className="shrink-0 bg-[#000000] border-t border-[#1e1e1e] z-20">
            <div
              className="grid items-center gap-x-2 px-1 py-1.5 text-[11.5px]"
              style={{ gridTemplateColumns: gridTemplate }}
            >
              <div className="text-center text-[10px] text-[#525252]">TOT</div>
              <div />
              <div className="text-[#737373] text-[11px]">{entries.length} LINES</div>
              <div />
              <div />
              {footerByDay.map((v, idx) => (
                <div
                  key={idx}
                  className={`text-center tabular-nums ${v > 0 ? 'text-[#ededed] font-bold' : 'text-[#333333]'}`}
                >
                  {v === 0 ? '·' : v.toLocaleString()}
                </div>
              ))}
              <div className="flex justify-end pr-0.5">
                <span
                  className={`px-2 py-0.5 rounded-[2px] tabular-nums font-bold ${
                    footerGrand > 0 ? 'bg-white text-black' : 'text-[#444444]'
                  }`}
                >
                  {footerGrand.toLocaleString()}
                </span>
              </div>
            </div>
            <div className="px-1 pb-1 text-[10.5px] text-[#4a4a4a] tracking-wider select-none">
              )&gt;
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
