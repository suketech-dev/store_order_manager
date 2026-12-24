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
  return (
    <div className="terminal-mouse-lock bg-[#080808] border-b border-[#1f1f1f] px-4 py-1.5 shrink-0 flex flex-wrap items-center justify-between gap-2 font-mono">
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-white tracking-widest uppercase shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-white inline-block" />
          CRYPTIC SHELL
        </span>
        <span className="text-[#2a2a2a] select-none">|</span>

        {/* Amadeus Workspace-style Template Tabs */}
        <div className="flex flex-wrap items-center gap-1">
          {sortedTemplates.map((t, idx) => {
            const active = t.id === activeTemplate.id;
            const units = t.items.reduce((s, it) => s + itemTotal(it), 0);
            return (
              <span
                key={t.id}
                className={`px-2 py-0.5 rounded-[3px] text-[10.5px] inline-flex items-center gap-1.5 transition-colors ${
                  active
                    ? 'bg-white text-black font-bold'
                    : 'bg-[#101010] text-[#7a7a7a] border border-[#1d1d1d]'
                }`}
              >
                <span className={`text-[9px] tabular-nums ${active ? 'text-black/60' : 'text-[#4d4d4d]'}`}>
                  W{idx + 1}
                </span>
                <span>{t.id}</span>
                {units > 0 && (
                  <span
                    className={`text-[9.5px] tabular-nums ${
                      active ? 'text-black/80 font-bold' : 'text-[#ededed]'
                    }`}
                  >
                    {units.toLocaleString()}
                  </span>
                )}
              </span>
            );
          })}
        </div>

        {(search.trim() || onlyOrdered || onlyInvalid || groupFilter) && (
          <div className="flex flex-wrap items-center gap-1 pl-2 border-l border-[#222222] text-[10px]">
            {search.trim() && (
              <span className="px-1.5 py-0.5 bg-white text-black font-bold rounded-[3px]">/{search.trim()}</span>
            )}
            {onlyOrdered && (
              <span className="px-1.5 py-0.5 bg-white text-black font-bold rounded-[3px]">F:ORD</span>
            )}
            {onlyInvalid && (
              <span className="px-1.5 py-0.5 border border-dashed border-white text-white font-bold rounded-[3px]">
                ERR:{invalidCount}
              </span>
            )}
            {groupFilter && (
              <span className="px-1.5 py-0.5 border border-[#333333] text-[#ededed] rounded-[3px]">{groupFilter}</span>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2.5 shrink-0 text-[10.5px]">
        <span className="text-[#8a8a8a] tabular-nums">
          ORD <strong className="text-white">{orderedSkus}/{activeTemplate.items.length}</strong>{' '}
          <span className="text-[#666666]">({totalUnits.toLocaleString()})</span>
        </span>
        <span className="text-[#262626]">|</span>
        <span className="hidden sm:inline text-[10px] text-[#737373] tracking-wide">D365:LOCK</span>
        <span className="text-[10px] text-[#ededed] font-bold tracking-wider">KB-100%</span>
      </div>
    </div>
  );
}
