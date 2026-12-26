import { AlertTriangle, Search, WifiOff } from 'lucide-react';
import { isPeriodEnded } from '../../utils/period';

export type SecoViewMode = 'gui' | 'split' | 'cmd';

interface SecoTopBarProps {
  storeInfo: string;
  isOnline: boolean;
  lastSavedAt: string | null;
  viewMode: SecoViewMode;
  onChangeViewMode: (mode: SecoViewMode) => void;
  actionQuery: string;
  onActionQueryChange: (q: string) => void;
  onActionSubmit: () => void;
  version: string;
}

export function SecoTopBar({
  storeInfo,
  isOnline,
  lastSavedAt,
  viewMode,
  onChangeViewMode,
  actionQuery,
  onActionQueryChange,
  onActionSubmit,
  version,
}: SecoTopBarProps) {
  const stale = storeInfo ? isPeriodEnded(storeInfo) : false;

  return (
    <header className="h-[var(--seco-topbar-h,48px)] bg-[#4495d4] border-b border-[#e5e5e5] px-4 flex items-center justify-between gap-4 shrink-0 select-none">
      {/* Left: Wordmark */}
      <div className="flex items-center gap-2.5 shrink-0">
        <span className="text-sm font-bold tracking-tight text-[#111827]">OrderDesk</span>
        <span className="text-[11px] font-mono text-[#111827]/75">{version.startsWith('v') ? version : `v${version}`}</span>
      </div>

      {/* Center: SECO universal command / search bar */}
      <form
        className="flex-1 max-w-xl min-w-[200px]"
        onSubmit={(e) => {
          e.preventDefault();
          onActionSubmit();
        }}
      >
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#111827]/55 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={actionQuery}
            onChange={(e) => onActionQueryChange(e.target.value)}
            placeholder="Enter a command or search SKU..."
            aria-label="Universal command or search"
            className="w-full h-8 pl-9 pr-3 rounded-full bg-[#ffffff] border border-[#e5e5e5] text-xs text-[#111827] placeholder-[#111827]/50 focus:outline-none focus:ring-2 focus:ring-[#111827]/20 transition"
          />
        </div>
      </form>

      {/* Right: Period alert, View Mode Switcher, Office/Save status */}
      <div className="flex items-center gap-2 shrink-0 text-[11px]">
        {stale && (
          <span
            role="alert"
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ffffff] border border-[#e37151] text-[#111827] font-semibold"
          >
            <AlertTriangle className="w-3 h-3 text-[#e37151]" />
            Period ended
          </span>
        )}

        <div
          role="group"
          aria-label="Workspace layout mode"
          className="inline-flex items-center rounded-full bg-[#ffffff] p-0.5 border border-[#e5e5e5]"
        >
          {(['gui', 'split', 'cmd'] as SecoViewMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onChangeViewMode(mode)}
              className={`px-2.5 py-0.5 rounded-full font-semibold uppercase transition ${
                viewMode === mode
                  ? 'bg-[#111827] text-[#ffffff]'
                  : 'text-[#111827]/75 hover:text-[#111827]'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>

        {isOnline ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#ffffff] text-[#111827] font-mono tabular-nums">
            <span className="w-2 h-2 rounded-full bg-[#5b9e4d]" />
            {lastSavedAt ? lastSavedAt : 'Saved'}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#de5833] text-[#111827] font-semibold">
            <WifiOff className="w-3 h-3" />
            Offline
          </span>
        )}
      </div>
    </header>
  );
}
