import {
  Download,
  Keyboard,
  PackageCheck,
  Table2,
  WifiOff,
} from 'lucide-react';
import type { TabKey } from '../types/order';

interface HeaderProps {
  activeTab: TabKey;
  onChangeTab: (tab: TabKey) => void;
  storeInfo: string;
  isOnline: boolean;
  lastSavedAt: string | null;
  onOpenShortcuts: () => void;
}

const NAV_ITEMS: { key: TabKey; label: string; icon: typeof Table2 }[] = [
  { key: 'matrix', label: 'Order', icon: Table2 },
  { key: 'export', label: 'Export File', icon: Download },
];

export function Header({
  activeTab,
  onChangeTab,
  storeInfo,
  isOnline,
  lastSavedAt,
  onOpenShortcuts,
}: HeaderProps) {
  return (
    <header className="bg-[#0a0a0a] border-b border-[#262626] sticky top-0 z-30">
      <div className="w-full px-3 sm:px-4 h-12 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-md bg-[#141414] border border-emerald-500/40 text-emerald-400 flex items-center justify-center shrink-0">
            <PackageCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-bold text-white truncate leading-tight">
              Store Order{' '}
              <span className="ml-1 text-[10px] font-mono text-emerald-400">
                v{__APP_VERSION__}
              </span>
            </div>
            <div className="text-[11px] text-[#737373] truncate leading-tight">{storeInfo}</div>
          </div>
        </div>

        {/* Strictly 2 Modules: Order / Export File */}
        <nav className="flex items-center gap-1 bg-[#111111] border border-[#262626] p-0.5 rounded-lg shrink-0">
          {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onChangeTab(key)}
                className={`h-7 px-3 rounded-md text-xs font-medium transition inline-flex items-center gap-1.5 whitespace-nowrap ${
                  active
                    ? 'bg-white text-black font-semibold'
                    : 'text-[#a1a1a1] hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {isOnline ? (
            <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] font-mono text-[#8a8a8a] tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              {lastSavedAt ? lastSavedAt : 'Saved'}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-amber-300">
              <WifiOff className="w-3 h-3 shrink-0" />
              <span className="hidden sm:inline">Offline</span>
            </span>
          )}
          <button
            type="button"
            onClick={onOpenShortcuts}
            aria-label="Keyboard shortcuts"
            title="Shortcuts (?)"
            className="w-8 h-8 rounded-md border border-[#262626] bg-[#111111] hover:bg-[#1a1a1a] text-[#ededed] inline-flex items-center justify-center transition"
          >
            <Keyboard className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
