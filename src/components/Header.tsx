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
    <header className="h-11 bg-[#000000] border-b border-[#1f1f1f] sticky top-0 z-30 shrink-0 select-none">
      <div className="w-full h-full px-3 sm:px-4 flex items-center justify-between gap-4">
        {/* Vercel-style Breadcrumb Brand */}
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/icon.svg"
            alt="OrderDesk"
            className="w-5 h-5 rounded shrink-0"
            draggable={false}
          />
          <div className="flex items-center gap-2 min-w-0 text-xs whitespace-nowrap">
            <span className="font-semibold text-[#ededed] tracking-tight">OrderDesk</span>
            <span className="text-[#333333]">/</span>
            <span className="hidden sm:inline text-[11px] font-mono text-[#888888] truncate">
              {storeInfo}
            </span>
          </div>
        </div>

        {/* Minimal Geist Status Strip */}
        <div className="flex items-center gap-3 shrink-0 text-[11px] font-mono whitespace-nowrap">
          <span className="text-[#525252]">v{__APP_VERSION__}</span>
          <span className="text-[#262626]">|</span>
          <span className="px-1.5 py-0.5 rounded bg-[#141414] border border-[#262626] text-[#ededed] text-[11px] font-medium tracking-wide">
            GUI
          </span>
          <span className="text-[#262626]">|</span>
          {isOnline ? (
            <span className="inline-flex items-center gap-1.5 text-[#888888] tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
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
