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
  safePage: number;
  totalPages: number;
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
  safePage,
  totalPages,
}: OrderTerminalBarProps) {
  return (
    <div className="terminal-mouse-lock bg-[#0a0a0a] border border-[#222222] rounded-md px-3 py-1.5 shrink-0 flex flex-wrap items-center justify-between gap-2 font-mono">
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-white tracking-wider uppercase shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-white inline-block" />
          TERMINAL
        </span>
        <span className="text-[#2e2e2e] select-none">|</span>

        <div className="flex flex-wrap items-center gap-0.5">
          {sortedTemplates.map((t) => {
            const active = t.id === activeTemplate.id;
            const units = t.items.reduce((s, it) => s + itemTotal(it), 0);
            return (
              <span
                key={t.id}
                className={`px-2 py-0.5 rounded text-[11px] inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-white text-black font-semibold'
                    : 'text-[#888888]'
                }`}
              >
                <span>{t.id}</span>
                {units > 0 && (
                  <span
                    className={`text-[10px] tabular-nums ${
                      active ? 'text-black/75 font-bold' : 'text-[#ededed]'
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
          <div className="flex flex-wrap items-center gap-1.5 pl-2 border-l border-[#222222] text-[10px]">
            {search.trim() && (
              <span className="px-1.5 py-0.5 bg-white text-black font-semibold rounded">/{search.trim()}</span>
            )}
            {onlyOrdered && (
              <span className="px-1.5 py-0.5 bg-white text-black font-semibold rounded">ORDERED</span>
            )}
            {onlyInvalid && (
              <span className="px-1.5 py-0.5 border border-dashed border-white text-white font-semibold rounded">
                MULT-ERR:{invalidCount}
              </span>
            )}
            {groupFilter && (
              <span className="px-1.5 py-0.5 border border-[#333333] text-[#ededed] rounded">{groupFilter}</span>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2.5 shrink-0 text-[11px]">
        <span className="text-[#a1a1a1] tabular-nums">
          ORD <strong className="text-white">{orderedSkus}/{activeTemplate.items.length}</strong>{' '}
          <span className="text-[#737373]">({totalUnits.toLocaleString()})</span>
        </span>
        {totalPages > 1 && (
          <span className="text-[#ededed] text-[10px] tabular-nums">
            P{safePage}/{totalPages}
          </span>
        )}
        <span className="text-[#2e2e2e]">|</span>
        <span className="hidden sm:inline text-[10px] text-[#888888] tracking-wide">D365FO:LOCK</span>
        <span className="text-[10px] text-[#ededed] font-semibold tracking-wider">KB-100%</span>
      </div>
    </div>
  );
}
