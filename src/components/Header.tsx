import {
  Download,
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
}: HeaderProps) {
  return (
    <header className="bg-[#0a0a0a] border-b border-[#1f1f23] sticky top-0 z-30">
      <div className="w-full px-3 sm:px-4 h-12 flex items-center justify-between gap-4">
        {/* Brand */}
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/icon.svg"
            alt="ExportSO"
            className="w-7 h-7 rounded-md shrink-0 select-none"
            draggable={false}
          />
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-semibold text-white truncate leading-tight">
              ExportSO · D365FO
              <span className="ml-1.5 text-[10px] font-mono font-normal text-emerald-400">
                v{__APP_VERSION__}
              </span>
            </div>
            <div className="text-[11px] text-[#737373] truncate leading-tight">{storeInfo}</div>
          </div>
        </div>

        {/* Strictly 2 Modules — Flat Underline Tabs (no nested boxes) */}
        <nav className="flex items-center gap-1 h-full shrink-0" aria-label="Primary">
          {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onChangeTab(key)}
                className={`h-full px-3 text-xs font-medium transition inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 ${
                  active
                    ? 'border-emerald-400 text-white font-semibold'
                    : 'border-transparent text-[#8a8a8a] hover:text-[#e4e4e7]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            );
          })}
        </nav>

        {/* Status (Keyboard Shortcuts removed in GUI mode) */}
        <div className="flex items-center gap-2 shrink-0">
          {isOnline ? (
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-mono text-[#737373] tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              {lastSavedAt ? lastSavedAt : 'Saved'}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-amber-300">
              <WifiOff className="w-3 h-3 shrink-0" />
              <span className="hidden sm:inline">Offline</span>
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
