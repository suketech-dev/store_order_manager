import { Download, Home, Table2 } from 'lucide-react';
import type { TabKey } from '../types/order';

interface LeftNavRailProps {
  activeTab: TabKey;
  onChangeTab: (tab: TabKey) => void;
  onGoHome: () => void;
}

const NAV_ITEMS: { key: TabKey; label: string; icon: typeof Table2 }[] = [
  { key: 'matrix', label: 'Order', icon: Table2 },
  { key: 'export', label: 'Export', icon: Download },
];

export function LeftNavRail({ activeTab, onChangeTab, onGoHome }: LeftNavRailProps) {
  return (
    <aside
      aria-label="Modules"
      className="w-[60px] shrink-0 bg-[#ffffff] border-r border-[#e5e5e5] flex flex-col items-center justify-between py-3 select-none"
    >
      <div className="flex flex-col items-center gap-1.5">
        {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
          const active = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              title={key === 'export' ? 'Export File' : 'Order'}
              onClick={() => onChangeTab(key)}
              className={`relative w-12 py-2 rounded-md flex flex-col items-center justify-center gap-1 transition-colors ${
                active
                  ? 'bg-[#4495d4]/12 text-[#4495d4]'
                  : 'text-[#64748b] hover:text-[#4495d4] hover:bg-[#e5e5e5]/50'
              }`}
            >
              {active && (
                <span className="absolute -left-1.5 top-1.5 bottom-1.5 w-[3px] bg-[#4495d4] rounded-r" />
              )}
              <Icon className="w-4 h-4" strokeWidth={active ? 2.2 : 1.7} />
              <span className="text-[11px] font-medium leading-none tracking-tight">
                {label}
              </span>
            </button>
          );
        })}
      </div>

      <div className="w-full px-1.5 pt-2 border-t border-[#e5e5e5] flex flex-col items-center">
        <button
          type="button"
          title="Back to Home"
          onClick={onGoHome}
          className="w-12 py-2 rounded-md flex flex-col items-center justify-center gap-1 text-[#64748b] hover:text-[#e37151] hover:bg-[#e37151]/10 transition-colors"
        >
          <Home className="w-4 h-4" strokeWidth={1.8} />
          <span className="text-[11px] font-medium leading-none tracking-tight">
            Home
          </span>
        </button>
      </div>
    </aside>
  );
}
