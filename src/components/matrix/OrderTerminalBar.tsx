import type { OrderTemplate } from '../../types/order';
import { isPeriodEnded } from '../../utils/period';
import { itemTotal } from '../../utils/orderMath';

interface OrderTerminalBarProps {
  sortedTemplates: OrderTemplate[];
  activeTemplate: OrderTemplate | null;
  activeModule: 'order' | 'export' | 'ref';
  storeCode?: string;
  storeName?: string;
  search?: string;
  onlyOrdered?: boolean;
  onlyInvalid?: boolean;
  invalidCount?: number;
  groupFilter?: string;
  orderedSkus?: number;
  totalUnits?: number;
}

export function OrderTerminalBar({
  sortedTemplates,
  activeTemplate,
  activeModule,
  storeCode = '',
  storeName = '',
  search = '',
  onlyOrdered = false,
  onlyInvalid = false,
  invalidCount = 0,
  groupFilter = '',
  orderedSkus = 0,
  totalUnits = 0,
}: OrderTerminalBarProps) {
  const isExport = activeModule === 'export';
  const isRef = activeModule === 'ref';
  const allItems = sortedTemplates.flatMap((t) => t.items);
  const shownSkus = isExport ? allItems.filter((it) => itemTotal(it) > 0).length : orderedSkus;
  const shownItems = isExport ? allItems.length : (activeTemplate?.items.length ?? 0);
  const shownUnits = isExport ? allItems.reduce((s, it) => s + itemTotal(it), 0) : totalUnits;
  const dayCount = activeTemplate?.days.length ?? 0;
  const firstDate = activeTemplate?.days[0]?.date ? activeTemplate.days[0].date.slice(0, 5) : '';
  const lastDate = activeTemplate?.days[dayCount - 1]?.date ? activeTemplate.days[dayCount - 1].date.slice(0, 10) : '';
  const dateSpan = firstDate && lastDate ? `${firstDate}-${lastDate}` : '--/--';
  const resolvedCode = activeTemplate?.storeCode || storeCode;
  const resolvedName = activeTemplate?.storeName || storeName;
  const storeCfg = [resolvedCode, resolvedName].filter(Boolean).join(' ') || 'NO STORE';

  return (
    <header className="terminal-mouse-lock shrink-0 flex flex-col bg-[#000000] text-xs font-mono uppercase select-none border-b border-[#262626]">
      {/* Persistent Monochrome CMD Head Bar (NO ICON) */}
      <div className={`h-11 px-4 bg-[#000000] flex items-center justify-between gap-4 whitespace-nowrap overflow-hidden ${!isRef ? 'border-b border-[#222222]' : ''}`}>
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-bold text-white">ORDERDESK</span>
          <span className="text-[#a1a1a1]">V{__APP_VERSION__}</span>
          {!isRef && (
            <>
          <span className="text-[#333333]">|</span>
          <span className="text-[#d4d4d4] truncate max-w-[260px]" title={storeCfg}>
            {storeCfg}
          </span>
          {activeTemplate && (
            <>
              {isPeriodEnded(lastDate) && (
                <span role="alert" className="px-1.5 bg-white text-black font-bold">PERIOD ENDED</span>
              )}
              {!isExport && (
              <>
              <span className="hidden lg:inline text-[#333333]">|</span>
              <span className="hidden lg:inline text-[#a3a3a3] tabular-nums">
                {dateSpan} ({dayCount}D)
              </span>
              </>
              )}
              <span className="hidden md:inline text-[#333333]">|</span>
              <span className="hidden md:inline text-white font-bold tabular-nums">
                {shownSkus}/{shownItems} · {shownUnits.toLocaleString()}U
              </span>
            </>
          )}

          {(search.trim() || onlyOrdered || onlyInvalid || groupFilter) && (
            <div className="flex items-center gap-1.5 pl-2 border-l border-[#262626] shrink-0">
              {search.trim() && (
                <span className="px-1.5 py-0.5 bg-white text-black font-bold rounded-none">
                  SR:{search.trim().toUpperCase()}
                </span>
              )}
              {onlyOrdered && (
                <span className="px-1.5 py-0.5 bg-white text-black font-bold rounded-none">FO</span>
              )}
              {onlyInvalid && (
                <span className="px-1.5 py-0.5 border border-white text-white font-bold rounded-none">
                  FM:{invalidCount}
                </span>
              )}
              {groupFilter && (
                <span className="px-1.5 py-0.5 border border-[#767676] text-white font-bold rounded-none">
                  GR:{groupFilter.trim().slice(0, 6).toUpperCase()}
                </span>
              )}
            </div>
          )}
            </>
          )}
        </div>

        {/* Right: current page only */}
        <span className="font-bold text-white shrink-0">
          {activeModule === 'ref' ? 'REF' : activeModule === 'export' ? 'EXPORT' : 'ORDER'}
        </span>
      </div>

      {/* Persistent Template Strip + 2 Module Tabs (ORDER / EXPORT) */}
      {activeModule === 'order' && (
      <div className="h-[30px] px-4 bg-[#000000] flex items-stretch whitespace-nowrap overflow-hidden">
        <div className="flex items-stretch min-w-0">
          {sortedTemplates.length === 0 ? (
            <span className="px-3 inline-flex items-center text-[#a3a3a3]">
              NO TEMPLATES LOADED
            </span>
          ) : (
            sortedTemplates.map((t, idx) => {
              const active = activeModule === 'order' && activeTemplate?.id === t.id;
              const units = t.items.reduce((s, it) => s + itemTotal(it), 0);
              return (
                <span
                  key={t.id}
                  className={`w-[120px] px-2 inline-flex items-center gap-2 shrink-0 rounded-none ${
                    active
                      ? 'bg-white text-black font-bold'
                      : 'text-[#a3a3a3]'
                  }`}
                >
                  <span className="inline-flex items-center gap-1 min-w-0">
                    <span className={`tabular-nums ${active ? 'text-black/60' : 'text-[#a3a3a3]'}`}>
                      [F{idx + 1}]
                    </span>
                    <span className="truncate">{t.id}</span>
                  </span>
                  <span
                    className={`tabular-nums text-right ${
                      units > 0
                        ? active ? 'text-black font-bold' : 'text-[#d4d4d4]'
                        : 'text-transparent'
                    }`}
                  >
                    {units > 0 ? units.toLocaleString() : '0'}
                  </span>
                </span>
              );
            })
          )}
        </div>

      </div>
      )}
    </header>
  );
}
