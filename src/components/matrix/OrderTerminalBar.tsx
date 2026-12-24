import type { OrderTemplate } from '../../types/order';
import { itemTotal } from '../../utils/orderMath';

interface OrderTerminalBarProps {
  sortedTemplates: OrderTemplate[];
  activeTemplate: OrderTemplate;
  search: string;
  onlyOrdered: boolean;
  onlyInvalid: boolean;
  invalidCount: number;
  groupFilter: string;
  orderedSkus: number;
  totalUnits: number;
}

export function OrderTerminalBar({
  sortedTemplates,
  activeTemplate,
  search,
  onlyOrdered,
  onlyInvalid,
  invalidCount,
  groupFilter,
  orderedSkus,
  totalUnits,
}: OrderTerminalBarProps) {
  const dayCount = activeTemplate.days.length;
  const firstDate = activeTemplate.days[0]?.date ? activeTemplate.days[0].date.slice(0, 5) : '';
  const lastDate = activeTemplate.days[dayCount - 1]?.date ? activeTemplate.days[dayCount - 1].date.slice(0, 5) : '';
  const dateSpan = firstDate && lastDate ? `${firstDate}-${lastDate}` : '--/--';

  return (
    <div className="terminal-mouse-lock shrink-0 flex flex-col gap-1.5 px-3 pt-2 bg-[#000000] font-mono">
      {/* Block 1: Fixed Command Page Identity Strip */}
      <div className="h-[34px] px-3 rounded-[4px] border border-[#1f1f1f] bg-[#0a0a0a] flex items-center justify-between gap-2 text-[11px] whitespace-nowrap overflow-hidden">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center justify-center w-5 h-5 rounded-[3px] border border-[#333333] bg-[#141414] text-white font-bold text-[10px] leading-none shrink-0">
            &gt;_
          </span>
          <span className="w-[106px] shrink-0 text-white font-bold tracking-tight">
            Command Page
          </span>
          <span className="w-[62px] text-center px-1.5 py-0.5 rounded-[3px] bg-[#141414] border border-[#2a2a2a] text-white font-bold tabular-nums shrink-0">
            {activeTemplate.id}
          </span>
          <span className="w-[74px] text-center px-1.5 py-0.5 rounded-[3px] bg-[#0e0e0e] border border-[#1e1e1e] text-[#cfcfcf] tabular-nums shrink-0">
            {orderedSkus}/{activeTemplate.items.length}
          </span>
          <span className="w-[98px] text-center px-1.5 py-0.5 rounded-[3px] bg-[#0e0e0e] border border-[#1e1e1e] text-[#a8a8a8] tabular-nums shrink-0">
            {dateSpan}
          </span>
          <span className="hidden sm:inline-block w-[78px] text-right px-2 py-0.5 rounded-[3px] bg-[#0e0e0e] border border-[#1e1e1e] text-white font-semibold tabular-nums shrink-0">
            {totalUnits.toLocaleString()}u
          </span>

          {(search.trim() || onlyOrdered || onlyInvalid || groupFilter) && (
            <div className="flex items-center gap-1 pl-2 border-l border-[#222222] text-[10px] shrink-0">
              {search.trim() && (
                <span className="px-1.5 py-0.5 bg-white text-black font-bold rounded-[2px]">/{search.trim()}</span>
              )}
              {onlyOrdered && (
                <span className="px-1.5 py-0.5 bg-white text-black font-bold rounded-[2px]">F:ORD</span>
              )}
              {onlyInvalid && (
                <span className="px-1.5 py-0.5 border border-dashed border-white text-white font-bold rounded-[2px]">
                  ERR:{invalidCount}
                </span>
              )}
              {groupFilter && (
                <span className="px-1.5 py-0.5 border border-[#333333] text-[#ededed] rounded-[2px]">
                  G:{groupFilter.trim().slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0 text-[10px]">
          <span className="hidden md:inline-block w-[112px] text-center px-2 py-0.5 rounded-[3px] border border-[#222222] bg-[#0e0e0e] text-[#8a8a8a]">
            D365FO:LOCK
          </span>
          <span className="w-[70px] text-center px-2 py-0.5 rounded-[3px] border border-[#333333] bg-[#141414] text-white font-bold tracking-wider">
            KB-100%
          </span>
        </div>
      </div>

      {/* Block 2: Fixed Template Switcher Strip (F1..F7) */}
      <div className="h-[34px] px-2 rounded-[4px] border border-[#1f1f1f] bg-[#0a0a0a] flex items-center justify-between gap-2 whitespace-nowrap overflow-hidden">
        <div className="flex items-center gap-1.5 min-w-0">
          {sortedTemplates.map((t, idx) => {
            const active = t.id === activeTemplate.id;
            const units = t.items.reduce((s, it) => s + itemTotal(it), 0);
            return (
              <span
                key={t.id}
                className={`w-[100px] h-[24px] px-2 rounded-[3px] text-[10.5px] inline-flex items-center justify-between gap-1 shrink-0 ${
                  active
                    ? 'bg-white text-black font-bold border border-white'
                    : 'bg-[#111111] text-[#8a8a8a] border border-[#222222]'
                }`}
              >
                <span className="inline-flex items-center gap-1 min-w-0">
                  <span className={`text-[9.5px] tabular-nums ${active ? 'text-black/65' : 'text-[#5a5a5a]'}`}>
                    F{idx + 1}
                  </span>
                  <span className="truncate">{t.id}</span>
                </span>
                <span
                  className={`text-[9.5px] tabular-nums text-right ${
                    units > 0
                      ? active ? 'text-black/85 font-bold' : 'text-[#ededed]'
                      : 'text-transparent'
                  }`}
                >
                  {units > 0 ? units.toLocaleString() : '0'}
                </span>
              </span>
            );
          })}
        </div>

        <span className="w-[132px] h-[24px] px-2 rounded-[3px] border border-[#222222] bg-[#0e0e0e] inline-flex items-center justify-end gap-1.5 text-[10.5px] text-[#8a8a8a] tabular-nums shrink-0">
          <span>ORD</span>
          <strong className="text-white">{orderedSkus}/{activeTemplate.items.length}</strong>
        </span>
      </div>
    </div>
  );
}
