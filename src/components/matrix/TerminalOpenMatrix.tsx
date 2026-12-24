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
    <div className="terminal-mouse-lock flex-1 min-h-0 flex flex-col gap-1.5 px-3 py-1.5 bg-[#000000] select-none font-mono overflow-hidden">
      {/* Block 3: Fixed Cryptic Echo & Metadata Strip — each field owns its own fixed box */}
      <div className="shrink-0 h-[36px] px-3 rounded-[4px] border border-[#1f1f1f] bg-[#0a0a0a] flex items-center justify-between gap-2 text-[11px] whitespace-nowrap overflow-hidden">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="w-[96px] h-[22px] px-2 rounded-[3px] bg-[#141414] border border-[#2a2a2a] inline-flex items-center gap-1 text-white font-bold shrink-0">
            <span className="text-[#666666]">&gt;</span>
            <span className="truncate">rt/{headerTpl.id.toLowerCase()}</span>
          </span>
          <span className="hidden lg:inline-flex items-center w-[190px] h-[22px] px-2 rounded-[3px] bg-[#0e0e0e] border border-[#1e1e1e] text-[#8a8a8a] truncate shrink-0">
            {headerTpl.file}
          </span>
          <span className="w-[92px] h-[22px] px-2 rounded-[3px] bg-[#0e0e0e] border border-[#1e1e1e] inline-flex items-center justify-center text-[#cfcfcf] tabular-nums shrink-0">
            ORD {orderedCount}/{entries.length}
          </span>
          <span className="w-[66px] h-[22px] px-2 rounded-[3px] bg-[#0e0e0e] border border-[#1e1e1e] inline-flex items-center justify-center text-[#a8a8a8] tabular-nums shrink-0">
            {dayCount}D
          </span>
          <span className="w-[100px] h-[22px] px-2 rounded-[3px] bg-[#0e0e0e] border border-[#1e1e1e] inline-flex items-center justify-center text-[#cfcfcf] tabular-nums shrink-0">
            {dateSpan}
          </span>
          {cmdPreviewQuery.trim() && (
            <span className="h-[22px] px-2 rounded-[3px] bg-white text-black font-bold inline-flex items-center truncate max-w-[140px]">
              /{cmdPreviewQuery.trim()}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-[#666666] shrink-0">
          <span className="hidden sm:inline text-[10px] text-[#737373] mr-1">↑↓ เลื่อน</span>
          <History className="w-3.5 h-3.5" aria-hidden="true" />
          <SquareSplitHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
          <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="w-[46px] h-[22px] rounded-[3px] bg-[#141414] border border-[#2c2c2c] inline-flex items-center justify-center text-[10.5px] font-bold text-[#ededed] tabular-nums">
            {String(entries.length).padStart(2, '0')}LN
          </span>
        </div>
      </div>

      {/* Block 4: Dedicated Matrix Frame — fixed ruler, scroll-less-bar rows, fixed footer */}
      <div className="flex-1 min-h-0 flex flex-col rounded-[4px] border border-[#1f1f1f] bg-[#050505] overflow-hidden">
        <div className="flex-1 min-h-0 flex flex-col overflow-x-auto overflow-y-hidden no-scrollbar">
          <div className="w-fit min-w-full flex-1 min-h-0 flex flex-col">
            {/* Pinned Column Ruler Block */}
            <div
              className="shrink-0 h-[44px] grid items-center gap-x-2.5 px-2.5 bg-[#0d0d0d] border-b border-[#1f1f1f] text-[11px] uppercase tracking-wider text-[#808080]"
              style={{ gridTemplateColumns: gridTemplate }}
            >
              <div className="text-center">LN</div>
              <div>Code</div>
              <div>Description</div>
              <div className="text-center">GR</div>
              <div>Promo/Note</div>
              <div className="text-right">M</div>
              {headerTpl.days.map((d, idx) => {
                const isCmdCol = cmdPreviewDaySet.has(idx);
                const weekday = getThaiWeekdayShort(d.date);
                return (
                  <div
                    key={idx}
                    className={`flex flex-col items-center justify-center py-0.5 rounded-[2px] leading-tight ${
                      isCmdCol ? 'bg-white text-black font-bold' : 'text-[#8f8f8f]'
                    }`}
                  >
                    <span>
                      {idx + 1}
                      {weekday ? ` ${weekday}` : ''}
                    </span>
                    <span className={`tabular-nums text-[10.5px] ${isCmdCol ? 'text-black/75' : 'text-[#666666]'}`}>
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

            {/* Dedicated vertical scroll area — hidden scrollbar, Arrow Key navigation only */}
            <div data-order-table-scroll="true" className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden py-1 px-1 space-y-[2px] no-scrollbar">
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
                    className={`h-[34px] grid items-center gap-x-2.5 px-1.5 rounded-[3px] ${
                      isTargetRow
                        ? 'bg-[#141414] shadow-[inset_3px_0_0_#ffffff]'
                        : isDimmed
                          ? 'opacity-30'
                          : 'opacity-100'
                    }`}
                  >
                    {/* 1. Line no. */}
                    <div className="flex items-center justify-center">
                      <span
                        className={`inline-flex items-center justify-center min-w-[28px] px-1.5 py-1 rounded-[2px] text-[12.5px] leading-none tabular-nums ${
                          isTargetRow
                            ? 'bg-white text-black font-bold'
                            : total > 0
                              ? 'text-white font-semibold'
                              : 'text-[#737373]'
                        }`}
                      >
                        {isTargetRow ? padLine(it.l) : <HighlightText text={padLine(it.l)} query={cmdPreviewQuery} />}
                      </span>
                    </div>

                    {/* 2. Code (SKU) */}
                    <div className="text-[12px] text-[#949494] tabular-nums truncate">
                      <HighlightText text={it.c} query={cmdPreviewQuery} />
                    </div>

                    {/* 3. Description */}
                    <div
                      title={it.d}
                      className={`text-[13.5px] font-sans truncate ${
                        isTargetRow || total > 0 ? 'text-white font-semibold' : 'text-[#e5e5e5]'
                      }`}
                    >
                      <HighlightText text={it.d} query={cmdPreviewQuery} />
                    </div>

                    {/* 4. Groups (2-char uppercase) */}
                    <div className="flex items-center justify-center">
                      {grp ? (
                        <span
                          title={it.g}
                          className={`inline-flex items-center justify-center w-[32px] py-1 rounded-[2px] text-[11.5px] font-bold tracking-wider leading-none ${
                            isTargetRow
                              ? 'bg-[#2a2a2a] text-white'
                              : 'bg-[#111111] text-[#a8a8a8]'
                          }`}
                        >
                          <HighlightText text={grp} query={cmdPreviewQuery} />
                        </span>
                      ) : (
                        <span className="text-[11px] text-[#333333]">··</span>
                      )}
                    </div>

                    {/* 5. Promo / Note */}
                    <div
                      title={noteInfo.full}
                      className={`text-[11.5px] font-sans truncate ${
                        it.p ? 'text-[#cfcfcf] font-medium' : 'text-[#7a7a7a]'
                      }`}
                    >
                      {noteInfo.primary}
                    </div>

                    {/* 6. Multiple Qty */}
                    <div className="text-right text-[12.5px] tabular-nums text-[#8a8a8a]">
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
                      const cellBad = displayVal > 0 && it.m > 1 && displayVal % it.m !== 0;

                      return (
                        <div key={colIdx} className="flex items-center justify-center">
                          <span
                            className={`min-w-[46px] h-[24px] px-1.5 inline-flex items-center justify-center rounded-[3px] text-[13.5px] tabular-nums ${
                              isFlash
                                ? 'bg-white text-black font-bold'
                                : isTargetCell
                                  ? 'bg-white text-black font-bold'
                                  : cellBad
                                    ? 'border border-dashed border-white text-white font-bold'
                                    : v > 0
                                      ? isTargetCol
                                        ? 'bg-[#262626] text-white font-bold'
                                        : 'bg-[#1a1a1a] text-white font-bold'
                                      : isTargetCol
                                        ? 'bg-[#101010] text-[#666666]'
                                        : 'text-[#404040]'
                            }`}
                          >
                            {displayVal === 0 && !isTargetCell ? '·' : displayVal.toLocaleString()}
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
                          ? 'text-white font-bold'
                          : bad
                            ? 'text-white font-bold underline decoration-dashed'
                            : total > 0
                              ? 'text-white font-bold'
                              : 'text-[#3a3a3a]'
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
                <div className="py-16 text-center text-sm text-[#666666]">
                  NO MATCH FOUND · ตรวจสอบคำค้นหาหรือกด ESC เพื่อล้างตัวกรอง
                </div>
              )}
            </div>

            {/* Pinned Total Strip Block */}
            <div className="shrink-0 bg-[#0d0d0d] border-t border-[#1f1f1f] z-20">
              <div
                className="h-[38px] grid items-center gap-x-2.5 px-2.5 text-[13px]"
                style={{ gridTemplateColumns: gridTemplate }}
              >
                <div className="text-center text-[11px] text-[#666666]">TOT</div>
                <div className="text-[#8a8a8a] text-[12px]">{entries.length} LINES</div>
                <div />
                <div />
                <div />
                <div />
                {footerByDay.map((v, idx) => (
                  <div
                    key={idx}
                    className={`text-center tabular-nums ${v > 0 ? 'text-[#ededed] font-bold' : 'text-[#404040]'}`}
                  >
                    {v === 0 ? '·' : v.toLocaleString()}
                  </div>
                ))}
                {Array.from({ length: emptyDaySlots }).map((_, sIdx) => (
                  <div key={`empty-f-${sIdx}`} aria-hidden="true" />
                ))}
                <div className="flex justify-end pr-0.5">
                  <span
                    className={`px-2.5 py-0.5 rounded-[3px] tabular-nums font-bold ${
                      footerGrand > 0 ? 'bg-white text-black' : 'text-[#525252]'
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
    </div>
  );
}
