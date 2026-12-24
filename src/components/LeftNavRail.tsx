import { Download, Table2 } from 'lucide-react';
import type { TabKey } from '../types/order';

interface LeftNavRailProps {
  activeTab: TabKey;
  onChangeTab: (tab: TabKey) => void;
}

const NAV_ITEMS: { key: TabKey; label: string; icon: typeof Table2 }[] = [
  { key: 'matrix', label: 'Order', icon: Table2 },
  { key: 'export', label: 'Export', icon: Download },
];

export function LeftNavRail({ activeTab, onChangeTab }: LeftNavRailProps) {
  return (
    <aside
      aria-label="Modules"
      className="w-[60px] shrink-0 bg-[#ffffff] border-r border-[#000000] flex flex-col items-center py-3 gap-1.5 select-none"
    >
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
                ? 'bg-[#000000] text-[#ffffff]'
                : 'text-[#000000]/60 hover:text-[#f50537] hover:bg-[#000000]/5'
            }`}
          >
            {active && (
              <span className="absolute -left-1.5 top-1.5 bottom-1.5 w-[3px] bg-[#f50537]" />
            )}
            <Icon className="w-4 h-4" strokeWidth={active ? 2.2 : 1.7} />
            <span className="text-[11px] font-medium leading-none tracking-tight">
              {label}
            </span>
          </button>
        );
      })}
    </aside>
  );
}
