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
      {/* Block 1: Unified OrderDesk head panel (matches GUI Header h-11 layout) */}
      <div className="h-11 px-3 sm:px-4 border-b border-[#222222] bg-[#0a0a0a] flex items-center justify-between gap-4 whitespace-nowrap overflow-hidden">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/icon.svg"
            alt="OrderDesk"
            className="w-6 h-6 rounded-none shrink-0"
            draggable={false}
          />
          <div className="flex items-center gap-2 min-w-0 text-xs">
            <span className="font-bold text-white tracking-tight font-sans">OrderDesk</span>
            <span className="text-[10px] font-mono text-emerald-400">v{__APP_VERSION__}</span>
            <span className="text-[#27272a]">|</span>
            <span className="shrink-0 text-[11px] text-[#a1a1a1] truncate max-w-[260px]" title={storeCfg}>
              {storeCfg}
            </span>
            <span className="hidden lg:inline text-[#27272a]">|</span>
            <span className="hidden lg:inline text-[11px] text-[#737373] tabular-nums">
              {dateSpan} ({dayCount}D)
            </span>
            <span className="hidden md:inline text-[#27272a]">|</span>
            <span className="hidden md:inline text-[11px] text-white font-semibold tabular-nums">
              {orderedSkus}/{activeTemplate.items.length} · {totalUnits.toLocaleString()}u
            </span>
          </div>

          {(search.trim() || onlyOrdered || onlyInvalid || groupFilter) && (
            <div className="flex items-center gap-1.5 pl-2.5 border-l border-[#262626] text-[10px] shrink-0">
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
                  GR:{groupFilter.trim().slice(0, 6).toUpperCase()}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Unified Right Status Strip */}
        <div className="flex items-center gap-2.5 shrink-0 text-[10.5px]">
          <span className="hidden xl:inline-block text-[#737373] truncate max-w-[180px]" title={activeTemplate.file}>
            {activeTemplate.file}
          </span>
          <span className="text-[#27272a] hidden xl:inline-block">|</span>
          <span className="text-[#8a8a8a]">D365FO:LOCK</span>
          <span className="text-[#27272a]">|</span>
          <span className="px-1.5 py-0.5 rounded-none border border-[#444444] text-white font-bold">
            CMD
          </span>
          <span className="text-[#27272a]">|</span>
          <span className="inline-flex items-center gap-1.5 text-white font-bold">
            <span className="w-1.5 h-1.5 rounded-none bg-emerald-400" />
            KB-100%
          </span>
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
