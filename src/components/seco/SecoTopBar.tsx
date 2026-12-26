import { AlertTriangle, Search, WifiOff } from 'lucide-react';
import { isPeriodEnded } from '../../utils/period';

export type SecoViewMode = 'gui' | 'cmd';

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
  const dark = viewMode === 'cmd';

  return (
    <header
      className={`h-[var(--seco-topbar-h,48px)] border-b px-4 flex items-center justify-between gap-4 shrink-0 select-none ${
        dark ? 'bg-[#1c2128] border-[#30363d]' : 'bg-[#4495d4] border-[#e5e5e5]'
      }`}
    >
      {/* Left: Wordmark */}
      <div className="flex items-center gap-2.5 shrink-0">
        <span className={`text-sm font-bold tracking-tight ${dark ? 'text-[#f1f5f9]' : 'text-[#111827]'}`}>
          OrderDesk
        </span>
        <span className={`text-[12px] font-mono ${dark ? 'text-[#94a3b8]' : 'text-[#111827]/75'}`}>
          {version.startsWith('v') ? version : `v${version}`}
        </span>
      </div>

      {/* Center: Universal command / search bar (hidden in CMD mode) */}
      {viewMode !== 'cmd' ? (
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
      ) : (
        <div className="flex-1" />
      )}

      {/* Right: Period alert, View Mode Switcher, Save status */}
      <div className="flex items-center gap-2 shrink-0 text-[12px]">
        {stale && (
          <span
            role="alert"
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border font-semibold ${
              dark
                ? 'bg-[#111317] border-[#e37151] text-[#f1f5f9]'
                : 'bg-[#ffffff] border-[#e37151] text-[#111827]'
            }`}
          >
            <AlertTriangle className="w-3 h-3 text-[#e37151]" />
            Period ended
          </span>
        )}

        <div
          role="group"
          aria-label="Workspace layout mode"
          className={`inline-flex items-center rounded-full p-0.5 border ${
            dark ? 'bg-[#111317] border-[#30363d]' : 'bg-[#ffffff] border-[#e5e5e5]'
          }`}
        >
          {(['gui', 'cmd'] as SecoViewMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onChangeViewMode(mode)}
              title="Cmd/Ctrl + K"
              className={`px-2.5 py-0.5 rounded-full font-semibold uppercase transition ${
                viewMode === mode
                  ? dark
                    ? 'bg-[#4495d4] text-[#111827]'
                    : 'bg-[#111827] text-[#ffffff]'
                  : dark
                    ? 'text-[#94a3b8] hover:text-[#f1f5f9]'
                    : 'text-[#111827]/75 hover:text-[#111827]'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>

        {isOnline ? (
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-mono tabular-nums ${
              dark ? 'bg-[#111317] border border-[#30363d] text-[#f1f5f9]' : 'bg-[#ffffff] text-[#111827]'
            }`}
          >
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
