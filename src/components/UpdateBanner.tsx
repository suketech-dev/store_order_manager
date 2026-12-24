import { RefreshCw, Sparkles, WifiOff, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

interface VersionPayload {
  version: string;
  builtAt?: string;
}

const CHECK_INTERVAL_MS = 10 * 60 * 1000;

export function UpdateBanner() {
  const [nextVersion, setNextVersion] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  );

  const checkVersion = useCallback(async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsOffline(true);
      return;
    }
    try {
      const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return;
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) return;
      const data = (await res.json()) as VersionPayload;
      if (data?.version && data.version !== __APP_VERSION__) {
        setNextVersion(data.version);
      }
    } catch {
      // Silently ignore offline / dev mode without version.json
    }
  }, []);

  useEffect(() => {
    void checkVersion();
    const timer = window.setInterval(() => {
      void checkVersion();
    }, CHECK_INTERVAL_MS);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void checkVersion();
      }
    };
    const onOnline = () => {
      setIsOffline(false);
      void checkVersion();
    };
    const onOffline = () => setIsOffline(true);

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [checkVersion]);

  const handleApplyUpdate = async () => {
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg?.waiting) {
          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
        await reg?.update();
      }
    } catch {
      // Fallback to direct reload if SW update fails
    }
    window.location.reload();
  };

  if (nextVersion && !dismissed) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-sm z-50 rounded-2xl border border-[#262626] bg-[#0a0a0a] shadow-2xl p-3.5 flex items-center justify-between gap-3 view-animate"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#ededed]">
              New version v{nextVersion} available
            </div>
            <div className="text-[11px] text-[#8a8a8a] truncate">
              Your local workspace data will be preserved.
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => void handleApplyUpdate()}
            className="h-8 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-semibold inline-flex items-center gap-1 transition whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Update
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss update notification"
            className="w-7 h-7 rounded-lg hover:bg-[#1a1a1a] text-[#8a8a8a] hover:text-[#ededed] inline-flex items-center justify-center transition"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  if (isOffline) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 z-40 rounded-xl border border-amber-500/40 bg-[#141108] text-amber-200 shadow-lg px-3.5 py-2 flex items-center gap-2 text-xs font-medium view-animate"
      >
        <WifiOff className="w-3.5 h-3.5 shrink-0" />
        <span>Offline · Changes save locally and Excel/ZIP export still works.</span>
      </div>
    );
  }

  return null;
}
