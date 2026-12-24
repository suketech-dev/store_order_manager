import { WifiOff } from 'lucide-react';

interface HeaderProps {
  storeInfo: string;
  isOnline: boolean;
  lastSavedAt: string | null;
}

export function Header({
  storeInfo,
  isOnline,
  lastSavedAt,
}: HeaderProps) {
  return (
    <header className="bg-[#0a0a0a] border-b border-[#1f1f23] sticky top-0 z-30">
      <div className="w-full px-3 sm:px-4 h-11 flex items-center justify-between gap-4">
        {/* Brand */}
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/icon.svg"
            alt="ExportSO"
            className="w-6 h-6 rounded-md shrink-0 select-none"
            draggable={false}
          />
          <div className="flex items-baseline gap-2 min-w-0">
            <span className="text-xs sm:text-sm font-semibold text-white whitespace-nowrap">
              ExportSO · D365FO
            </span>
            <span className="text-[10px] font-mono text-emerald-400 whitespace-nowrap">
              v{__APP_VERSION__}
            </span>
            <span className="hidden sm:inline text-[11px] text-[#737373] truncate">
              {storeInfo}
            </span>
          </div>
        </div>

        {/* Session Status */}
        <div className="flex items-center gap-2 shrink-0">
          {isOnline ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#737373] tabular-nums">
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
