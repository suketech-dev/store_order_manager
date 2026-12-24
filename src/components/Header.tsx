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
    <header className="h-11 bg-[#ffffff] border-b border-[#000000] sticky top-0 z-30 shrink-0 select-none">
      <div className="w-full h-full px-3 sm:px-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/icon.svg"
            alt="OrderDesk"
            className="w-5 h-5 rounded shrink-0"
            draggable={false}
          />
          <div className="flex items-center gap-2 min-w-0 text-xs whitespace-nowrap">
            <span className="font-bold text-[#000000] tracking-tight">OrderDesk</span>
            <span className="text-[#000000]/30">/</span>
            <span className="hidden sm:inline text-[11px] font-mono text-[#000000]/65 truncate">
              {storeInfo}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 text-[11px] font-mono whitespace-nowrap">
          <span className="text-[#000000]/50">v{__APP_VERSION__}</span>
          <span className="text-[#000000]/20">|</span>
          <span className="px-2 py-0.5 rounded bg-[#f50537] text-[#ffffff] text-[11px] font-bold">
            GUI
          </span>
          <span className="text-[#000000]/20">|</span>
          {isOnline ? (
            <span className="inline-flex items-center gap-1.5 text-[#000000]/80 tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full bg-[#f50537]" />
              {lastSavedAt ? lastSavedAt : 'Saved'}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[#f50537] font-semibold">
              <WifiOff className="w-3 h-3 shrink-0" />
              <span className="hidden sm:inline">Offline</span>
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
