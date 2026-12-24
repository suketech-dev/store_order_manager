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
    <header className="h-11 bg-[#0a0a0a] border-b border-[#1f1f23] sticky top-0 z-30 shrink-0 select-none">
      <div className="w-full h-full px-3 sm:px-4 flex items-center justify-between gap-4">
        {/* Unified Brand + Store Context (matches CMD head panel) */}
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/icon.svg"
            alt="OrderDesk"
            className="w-6 h-6 rounded-md shrink-0"
            draggable={false}
          />
          <div className="flex items-center gap-2 min-w-0 text-xs whitespace-nowrap">
            <span className="font-bold text-white tracking-tight">OrderDesk</span>
            <span className="text-[10px] font-mono text-emerald-400">v{__APP_VERSION__}</span>
            <span className="text-[#27272a]">|</span>
            <span className="hidden sm:inline text-[11px] font-mono text-[#a1a1a1] truncate">
              {storeInfo}
            </span>
          </div>
        </div>

        {/* Unified Right Status Strip */}
        <div className="flex items-center gap-2.5 shrink-0 text-[10.5px] font-mono whitespace-nowrap">
          <span className="hidden md:inline text-[#8a8a8a]">D365FO:LOCK</span>
          <span className="text-[#27272a] hidden md:inline">|</span>
          <span className="px-1.5 py-0.5 rounded bg-[#141418] text-emerald-300 font-semibold">
            GUI
          </span>
          <span className="text-[#27272a]">|</span>
          {isOnline ? (
            <span className="inline-flex items-center gap-1.5 text-[#a1a1a1] tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              {lastSavedAt ? lastSavedAt : 'Saved'}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-amber-300">
              <WifiOff className="w-3 h-3 shrink-0" />
              <span className="hidden sm:inline">Offline</span>
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
