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
  const dateSpan = firstDate && lastDate ? `${firstDate}-${lastDate}` : '';

  return (
    <div className="terminal-mouse-lock bg-[#080808] border-b border-[#1f1f1f] shrink-0 font-mono">
      {/* Amadeus Command Page Document Header */}
      <div className="px-4 h-[28px] flex items-center justify-between gap-2 border-b border-[#161616] text-[11px] whitespace-nowrap overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 text-white font-bold shrink-0">
            <span className="inline-flex items-center justify-center w-4 h-4 rounded-[2px] border border-[#3a3a3a] bg-[#121212] text-[9px] leading-none">
              &gt;_
            </span>
            <span className="tracking-tight">
              Command Page - {activeTemplate.id} ({orderedSkus}/{activeTemplate.items.length})
              {dateSpan ? ` - ${dateSpan}` : ''}
              {totalUnits > 0 ? ` - ${totalUnits.toLocaleString()}u` : ''}
            </span>
          </span>

          {(search.trim() || onlyOrdered || onlyInvalid || groupFilter) && (
            <div className="flex flex-wrap items-center gap-1 pl-2 border-l border-[#222222] text-[10px]">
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
                <span className="px-1.5 py-0.5 border border-[#333333] text-[#ededed] rounded-[2px]">G:{groupFilter.trim().slice(0, 2).toUpperCase()}</span>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0 text-[10px] text-[#737373]">
          <span className="hidden sm:inline">Owned by D365FO:LOCK</span>
          <span className="text-[#262626]">|</span>
          <span className="text-[#ededed] font-bold tracking-wider">KB-100%</span>
        </div>
      </div>

      {/* Workspace Tabs Strip (Amadeus Bottom/Document Switcher style) */}
      <div className="px-4 h-[32px] flex items-center justify-between gap-2 bg-[#050505] whitespace-nowrap overflow-hidden">
        <div className="flex flex-wrap items-center gap-1 min-w-0">
          {sortedTemplates.map((t, idx) => {
            const active = t.id === activeTemplate.id;
            const units = t.items.reduce((s, it) => s + itemTotal(it), 0);
            return (
              <span
                key={t.id}
                className={`w-[96px] h-[22px] px-2 rounded-[2px] text-[10.5px] inline-flex items-center justify-between gap-1 shrink-0 ${
                  active
                    ? 'bg-white text-black font-bold'
                    : 'bg-[#0e0e0e] text-[#7a7a7a] border border-[#1d1d1d]'
                }`}
              >
                <span className="inline-flex items-center gap-1 min-w-0">
                  <span className={`text-[9px] tabular-nums ${active ? 'text-black/60' : 'text-[#4d4d4d]'}`}>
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

        <span className="w-[120px] text-right text-[10px] text-[#666666] tabular-nums shrink-0">
          ORD <strong className="text-white">{orderedSkus}/{activeTemplate.items.length}</strong>{' '}
          <span className="text-[#525252]">({totalUnits.toLocaleString()})</span>
        </span>
      </div>
    </div>
  );
}
