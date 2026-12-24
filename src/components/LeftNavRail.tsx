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
      className="w-14 shrink-0 bg-[#08080a] border-r border-[#1f1f23] flex flex-col items-center py-2.5 gap-1.5 select-none"
    >
      {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
        const active = activeTab === key;
        return (
          <button
            key={key}
            type="button"
            title={key === 'export' ? 'Export File' : 'Order'}
            onClick={() => onChangeTab(key)}
            className={`relative w-11 py-2 rounded-lg flex flex-col items-center justify-center gap-1 transition ${
              active
                ? 'bg-[#141418] text-white'
                : 'text-[#737373] hover:text-[#e4e4e7] hover:bg-[#111115]'
            }`}
          >
            {active && (
              <span className="absolute -left-1.5 top-2 bottom-2 w-0.5 rounded-r bg-emerald-400" />
            )}
            <Icon className={`w-4 h-4 ${active ? 'text-emerald-400' : ''}`} />
            <span className="text-[10px] font-medium leading-none tracking-tight">
              {label}
            </span>
          </button>
        );
      })}
    </aside>
  );
}
