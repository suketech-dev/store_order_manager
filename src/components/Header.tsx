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
    <header className="h-11 bg-[#4495d4] border-b border-[#357db5] sticky top-0 z-30 shrink-0 select-none">
      <div className="w-full h-full px-3 sm:px-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/icon.svg"
            alt="OrderDesk"
            className="w-5 h-5 rounded shrink-0"
            draggable={false}
          />
          <div className="flex items-center gap-2 min-w-0 text-xs whitespace-nowrap">
            <span className="font-bold text-[#ffffff] tracking-tight">OrderDesk</span>
            <span className="text-[#ffffff]/45">/</span>
            <span className="hidden sm:inline text-[11px] font-mono text-[#ffffff]/90 truncate">
              {storeInfo}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 text-[11px] font-mono whitespace-nowrap">
          <span className="text-[#ffffff]/75">v{__APP_VERSION__}</span>
          <span className="text-[#ffffff]/35">|</span>
          <span className="px-2 py-0.5 rounded bg-[#ffffff] text-[#4495d4] text-[11px] font-bold">
            GUI
          </span>
          <span className="text-[#ffffff]/35">|</span>
          {isOnline ? (
            <span className="inline-flex items-center gap-1.5 text-[#ffffff] tabular-nums">
              <span className="w-2 h-2 rounded-full bg-[#5b9e4d] ring-2 ring-[#ffffff]/70" />
              {lastSavedAt ? lastSavedAt : 'Saved'}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#de5833] text-[#ffffff] font-semibold">
              <WifiOff className="w-3 h-3 shrink-0" />
              <span className="hidden sm:inline">Offline</span>
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
