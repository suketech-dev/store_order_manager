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
  const gridTemplate = `36px minmax(220px, 1.85fr) minmax(110px, 1fr) 40px repeat(${dayCount}, 56px) 58px`;

  const firstDate = headerTpl.days[0]?.date ? headerTpl.days[0].date.slice(0, 5) : '';
  const lastDate = headerTpl.days[dayCount - 1]?.date ? headerTpl.days[dayCount - 1].date.slice(0, 5) : '';
  const dateSpan = firstDate && lastDate ? `${firstDate}–${lastDate}` : '';

  return (
    <div className="terminal-mouse-lock flex-1 min-h-0 flex flex-col bg-[#000000] select-none font-mono">
      <div data-order-table-scroll="true" className="flex-1 min-h-0 overflow-auto px-4 sm:px-5 pb-3 scrollbar-thin">
        <div className="min-w-[820px]">
          {/* Amadeus Selling Platform Connect — Cryptic Output Header */}
          <div className="sticky top-0 z-20 bg-[#000000] pt-2 pb-1">
            <div className="flex items-center justify-between px-2 py-1 mb-1 rounded bg-[#0c0c0c] border border-[#1a1a1a] text-[10.5px] tracking-wide">
              <div className="flex items-center gap-2 text-[#a1a1a1]">
                <span className="text-white font-bold">RT/{headerTpl.id}</span>
                <span className="text-[#333333]">·</span>
                <span>{headerTpl.file}</span>
                {dateSpan && (
                  <>
                    <span className="text-[#333333]">·</span>
                    <span className="text-[#d4d4d4] tabular-nums">{dateSpan}</span>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2.5 text-[10px] text-[#737373] tabular-nums">
                <span>LN:{entries.length}</span>
                <span>DAYS:{dayCount}</span>
                <span className="text-[#a1a1a1]">MODE:CRYPTIC</span>
              </div>
            </div>

            {/* Open Borderless Coordinate Ruler */}
            <div
              className="grid items-center gap-x-2 px-1 py-1.5 border-b border-[#1c1c1c] text-[10px] uppercase tracking-wider text-[#666666]"
              style={{ gridTemplateColumns: gridTemplate }}
            >
              <div className="text-center">LN</div>
              <div>SKU / Description</div>
              <div>Note / Promo</div>
              <div className="text-right">M</div>
              {headerTpl.days.map((d, idx) => {
                const isCmdCol = cmdPreviewDaySet.has(idx);
                const weekday = getThaiWeekdayShort(d.date);
                return (
                  <div
                    key={idx}
                    className={`flex flex-col items-center justify-center py-0.5 rounded transition-colors leading-tight ${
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

          {/* Open Cryptic Stream Rows — zero vertical gridlines */}
          <div className="space-y-[1px] py-1">
            {entries.map(({ tpl, it }) => {
              const total = itemTotal(it);
              const isTargetRow = tpl.id === activeTemplateId && cmdPreviewSkuSet.has(it.c);
              const isDimmed = hasSelection && !isTargetRow;
              const bad = itemHasInvalidMult(it);

              // Live preview row total when preview values target this row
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
                  className={`grid items-center gap-x-2 min-h-[29px] px-1 rounded transition-all duration-150 ${
                    isTargetRow
                      ? 'bg-[#121212] shadow-[inset_2px_0_0_#ffffff]'
                      : isDimmed
                        ? 'opacity-35'
                        : 'opacity-100'
                  }`}
                >
                  {/* Amadeus Zero-Padded Line Index */}
                  <div
                    className={`text-center text-[11px] tabular-nums ${
                      isTargetRow
                        ? 'text-white font-bold'
                        : total > 0
                          ? 'text-white font-semibold'
                          : 'text-[#5a5a5a]'
                    }`}
                  >
                    <HighlightText text={padLine(it.l)} query={cmdPreviewQuery} />
                  </div>

                  {/* SKU + Product Name */}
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

                  {/* Note / Promo */}
                  <div
                    title={[it.p, it.n].filter(Boolean).join(' · ') || ''}
                    className="text-[11px] font-sans text-[#6b6b6b] truncate"
                  >
                    {it.p ? (
                      <>
                        <span className="text-[#c4c4c4] font-medium">{it.p}</span>
                        {it.n ? ` · ${it.n}` : ''}
                      </>
                    ) : (
                      it.n || ''
                    )}
                  </div>

                  {/* Multiple */}
                  <div className="text-right text-[11px] tabular-nums text-[#666666]">
                    {it.m}
                  </div>

                  {/* 7-Day Cryptic Values */}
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
                          className={`min-w-[42px] h-[21px] px-1 inline-flex items-center justify-center rounded-[3px] text-[12px] tabular-nums transition-all duration-150 ${
                            isFlash
                              ? 'bg-white text-black font-bold'
                              : isTargetCell
                                ? 'bg-white text-black font-bold'
                                : cellBad
                                  ? 'border border-dashed border-white text-white font-bold'
                                  : v > 0
                                    ? 'bg-[#171717] text-white font-bold'
                                    : 'text-[#2a2a2a]'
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

          {/* Amadeus Cryptic Footer Total Strip */}
          <div
            className="sticky bottom-0 z-10 grid items-center gap-x-2 px-1 py-2 mt-1.5 border-t border-[#1e1e1e] bg-[#000000] text-[11.5px]"
            style={{ gridTemplateColumns: gridTemplate }}
          >
            <div className="text-center text-[10px] text-[#525252]">TOT</div>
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
                className={`px-2 py-0.5 rounded-[3px] tabular-nums font-bold ${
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
