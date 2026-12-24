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
      className="w-[60px] shrink-0 bg-[#000000] border-r border-[#1f1f1f] flex flex-col items-center py-3 gap-1 select-none"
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
                ? 'bg-[#141414] text-white'
                : 'text-[#666666] hover:text-[#ededed] hover:bg-[#0d0d0d]'
            }`}
          >
            {active && (
              <span className="absolute -left-1.5 top-1.5 bottom-1.5 w-[2px] bg-white" />
            )}
            <Icon className="w-4 h-4" strokeWidth={active ? 2 : 1.6} />
            <span className="text-[10px] font-medium leading-none tracking-tight">
              {label}
            </span>
          </button>
        );
      })}
    </aside>
  );
}
