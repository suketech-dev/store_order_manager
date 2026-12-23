import { RefreshCw, Sparkles, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

interface VersionPayload {
  version: string;
  builtAt?: string;
}

const CHECK_INTERVAL_MS = 10 * 60 * 1000;

export function UpdateBanner() {
  const [nextVersion, setNextVersion] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);

  const checkVersion = useCallback(async () => {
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
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [checkVersion]);

  if (!nextVersion || dismissed) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-sm z-50 rounded-2xl border border-teal-200 dark:border-teal-700 bg-white dark:bg-[#131b26] shadow-2xl p-3.5 flex items-center justify-between gap-3 view-animate"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-xl bg-teal-50 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
          <Sparkles className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            มีเวอร์ชันใหม่ v{nextVersion}
          </div>
          <div className="text-[11px] text-zinc-500 dark:text-slate-400 truncate">
            ข้อมูลในเครื่องจะไม่สูญหายหลังรีเฟรช
          </div>
        </div>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="h-8 px-3 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold inline-flex items-center gap-1 transition whitespace-nowrap"
        >
          <RefreshCw className="w-3.5 h-3.5" /> อัปเดต
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="ปิดการแจ้งเตือนอัปเดต"
          className="w-7 h-7 rounded-lg hover:bg-zinc-100 dark:hover:bg-slate-800 text-zinc-400 inline-flex items-center justify-center"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
