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
    <div className="terminal-mouse-lock shrink-0 flex flex-col bg-[#000000] font-mono">
      {/* Row 1: Clean Terminal Identity Line (fixed slots, zero box clutter) */}
      <div className="h-[30px] px-4 border-b border-[#161616] flex items-center justify-between gap-2 text-[11px] whitespace-nowrap overflow-hidden">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-[116px] shrink-0 text-[#ededed] font-bold tracking-tight inline-flex items-center gap-1.5">
            <span className="text-[#666666]">&gt;_</span>
            <span>Command Page</span>
          </span>
          <span className="w-[56px] shrink-0 text-white font-bold tabular-nums">
            {activeTemplate.id}
          </span>
          <span className="w-[66px] shrink-0 text-[#a1a1a1] tabular-nums">
            {orderedSkus}/{activeTemplate.items.length}
          </span>
          <span className="w-[92px] shrink-0 text-[#7a7a7a] tabular-nums">
            {dateSpan}
          </span>
          <span className="hidden sm:inline-block w-[74px] text-right shrink-0 text-white font-semibold tabular-nums">
            {totalUnits.toLocaleString()}u
          </span>

          {(search.trim() || onlyOrdered || onlyInvalid || groupFilter) && (
            <div className="flex items-center gap-1.5 pl-3 border-l border-[#222222] text-[10px] shrink-0">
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
                <span className="text-white font-bold">
                  G:{groupFilter.trim().slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0 text-[10.5px]">
          <span className="hidden md:inline-block w-[86px] text-right text-[#666666]">
            D365FO:LOCK
          </span>
          <span className="w-[62px] text-right text-[#ededed] font-bold tracking-wider">
            KB-100%
          </span>
        </div>
      </div>

      {/* Row 2: Fixed-Width Terminal Tab Strip (F1..F7) */}
      <div className="h-[32px] px-4 border-b border-[#1c1c1c] bg-[#050505] flex items-center justify-between gap-2 whitespace-nowrap overflow-hidden">
        <div className="flex items-center gap-1.5 min-w-0">
          {sortedTemplates.map((t, idx) => {
            const active = t.id === activeTemplate.id;
            const units = t.items.reduce((s, it) => s + itemTotal(it), 0);
            return (
              <span
                key={t.id}
                className={`w-[98px] h-[22px] px-2 rounded-[2px] text-[10.5px] inline-flex items-center justify-between gap-1 shrink-0 ${
                  active
                    ? 'bg-white text-black font-bold'
                    : 'text-[#737373]'
                }`}
              >
                <span className="inline-flex items-center gap-1 min-w-0">
                  <span className={`text-[9.5px] tabular-nums ${active ? 'text-black/60' : 'text-[#4d4d4d]'}`}>
                    F{idx + 1}
                  </span>
                  <span className="truncate">{t.id}</span>
                </span>
                <span
                  className={`text-[9.5px] tabular-nums text-right ${
                    units > 0
                      ? active ? 'text-black/85 font-bold' : 'text-[#d4d4d4]'
                      : 'text-transparent'
                  }`}
                >
                  {units > 0 ? units.toLocaleString() : '0'}
                </span>
              </span>
            );
          })}
        </div>

        <span className="w-[100px] text-right text-[10.5px] text-[#737373] tabular-nums shrink-0">
          ORD <strong className="text-white">{orderedSkus}/{activeTemplate.items.length}</strong>
        </span>
      </div>
    </div>
  );
}
