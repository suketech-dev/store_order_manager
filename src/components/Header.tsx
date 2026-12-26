import { AlertTriangle, ArrowLeft, WifiOff } from 'lucide-react';
import { isPeriodEnded } from '../utils/period';

interface HeaderProps {
  storeInfo: string;
  isOnline: boolean;
  lastSavedAt: string | null;
  onGoHome: () => void;
}

export function Header({
  storeInfo,
  isOnline,
  lastSavedAt,
  onGoHome,
}: HeaderProps) {
  return (
    <header className="h-11 bg-[#4495d4] border-b border-[#e5e5e5] sticky top-0 z-30 shrink-0 select-none">
      <div className="w-full h-full px-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onGoHome}
            title="Back to Home"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ffffff] border border-[#e5e5e5] text-[11px] font-semibold text-[#111827] hover:opacity-90 transition shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Home
          </button>
          <span className="font-bold text-sm text-[#111827] tracking-tight shrink-0">
            OrderDesk
          </span>
          <div className="flex items-center gap-2 min-w-0 whitespace-nowrap">
            <span className="text-xs text-[#111827]/40">/</span>
            <span className="text-xs font-medium text-[#111827]/90 truncate tabular-nums">
              {storeInfo}
            </span>
            {isPeriodEnded(storeInfo) && (
              <span
                role="alert"
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ffffff] border border-[#e37151] text-[#111827] text-[11px] font-semibold"
              >
                <AlertTriangle className="w-3 h-3 text-[#e37151]" /> Period ended
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 text-[11px] whitespace-nowrap">
          <span className="font-mono text-[#111827]/80">v{__APP_VERSION__}</span>
          <span className="px-2.5 py-0.5 rounded-full bg-[#ffffff] text-[#111827] font-bold">
            GUI
          </span>
          {isOnline ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#ffffff] text-[#111827] font-mono tabular-nums">
              <span className="w-2 h-2 rounded-full bg-[#5b9e4d]" />
              {lastSavedAt ? lastSavedAt : 'Saved'}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#de5833] text-[#111827] font-semibold">
              <WifiOff className="w-3 h-3 shrink-0" />
              Offline
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
