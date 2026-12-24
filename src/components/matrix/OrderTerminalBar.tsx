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
  const storeCfg = [activeTemplate.storeCode, activeTemplate.storeName].filter(Boolean).join(' ') || 'STORE_CONFIG';

  return (
    <div className="terminal-mouse-lock shrink-0 flex flex-col bg-[#000000] font-mono border-b border-[#262626]">
      {/* Block 1: Full-width square header with store_config & essential metrics only */}
      <div className="h-[32px] px-3 border-b border-[#222222] bg-[#080808] flex items-center justify-between gap-3 text-[11px] whitespace-nowrap overflow-hidden">
        <div className="flex items-center gap-3 min-w-0">
          <span className="shrink-0 text-white font-bold tracking-wide">
            CMD
          </span>
          <span className="text-[#2e2e2e] shrink-0">|</span>
          <span className="shrink-0 text-[#ededed] truncate max-w-[260px]" title={storeCfg}>
            {storeCfg}
          </span>
          <span className="text-[#2e2e2e] shrink-0">|</span>
          <span className="shrink-0 text-[#a1a1a1] tabular-nums">
            {dateSpan} ({dayCount}D)
          </span>
          <span className="hidden sm:inline-block text-[#2e2e2e] shrink-0">|</span>
          <span className="hidden sm:inline-block shrink-0 text-white font-semibold tabular-nums">
            {orderedSkus}/{activeTemplate.items.length} · {totalUnits.toLocaleString()}u
          </span>

          {(search.trim() || onlyOrdered || onlyInvalid || groupFilter) && (
            <div className="flex items-center gap-1.5 pl-3 border-l border-[#262626] text-[10px] shrink-0">
              {search.trim() && (
                <span className="px-1.5 py-0.5 bg-white text-black font-bold rounded-none">/{search.trim()}</span>
              )}
              {onlyOrdered && (
                <span className="px-1.5 py-0.5 bg-white text-black font-bold rounded-none">F:ORD</span>
              )}
              {onlyInvalid && (
                <span className="px-1.5 py-0.5 border border-white text-white font-bold rounded-none">
                  ERR:{invalidCount}
                </span>
              )}
              {groupFilter && (
                <span className="px-1.5 py-0.5 border border-[#444444] text-white font-bold rounded-none">
                  G:{groupFilter.trim().slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0 text-[10.5px]">
          <span className="hidden md:inline-block text-[#737373] truncate max-w-[200px]" title={activeTemplate.file}>
            {activeTemplate.file}
          </span>
          <span className="text-[#2e2e2e] hidden md:inline-block">|</span>
          <span className="text-[#a1a1a1]">D365FO:LOCK · MOUSE:OFF</span>
          <span className="text-[#2e2e2e]">|</span>
          <span className="text-white font-bold">KB-100%</span>
        </div>
      </div>

      {/* Block 2: Full-block square F1..F12 Template Strip (2 modules: ORDER / EXPORT) */}
      <div className="h-[30px] bg-[#000000] flex items-stretch justify-between whitespace-nowrap overflow-hidden">
        <div className="flex items-stretch min-w-0">
          {sortedTemplates.map((t, idx) => {
            const active = t.id === activeTemplate.id;
            const units = t.items.reduce((s, it) => s + itemTotal(it), 0);
            return (
              <span
                key={t.id}
                className={`w-[104px] px-2.5 border-r border-[#222222] text-[10.5px] inline-flex items-center justify-between gap-1 shrink-0 rounded-none ${
                  active
                    ? 'bg-white text-black font-bold'
                    : 'bg-[#050505] text-[#8a8a8a]'
                }`}
              >
                <span className="inline-flex items-center gap-1 min-w-0">
                  <span className={`text-[9.5px] tabular-nums ${active ? 'text-black/60' : 'text-[#525252]'}`}>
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

        <div className="flex items-stretch shrink-0 text-[10.5px] border-l border-[#222222]">
          <span className="px-3 inline-flex items-center bg-[#141414] text-white font-bold border-r border-[#222222]">
            1. ORDER
          </span>
          <span className="px-3 inline-flex items-center text-[#737373]">
            2. EXPORT (x)
          </span>
        </div>
      </div>
    </div>
  );
}
