import { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, RefreshCw, Sparkles, WifiOff } from 'lucide-react';

interface BootSplashScreenProps {
  dbReady: boolean;
  onComplete: () => void;
}

type UpdateStatus = 'checking' | 'available' | 'latest' | 'offline';

interface VersionPayload {
  version?: string;
}

export function BootSplashScreen({ dbReady, onComplete }: BootSplashScreenProps) {
  const [status, setStatus] = useState<UpdateStatus>('checking');
  const [nextVersion, setNextVersion] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const checkForUpdates = async () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        if (active) setStatus('offline');
        return;
      }

      try {
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.getRegistration();
          void reg?.update();
          if (reg?.waiting && active) {
            setNextVersion('latest');
            setStatus('available');
            return;
          }
        }

        const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!active) return;
        if (!res.ok) {
          setStatus('latest');
          return;
        }
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          setStatus('latest');
          return;
        }
        const data = (await res.json()) as VersionPayload;
        if (data?.version && data.version !== __APP_VERSION__) {
          setNextVersion(data.version);
          setStatus('available');
          return;
        }
        setStatus('latest');
      } catch {
        if (active) setStatus('latest');
      }
    };

    void checkForUpdates();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!dbReady) return;
    if (status === 'latest' || status === 'offline') {
      const timer = window.setTimeout(() => {
        onComplete();
      }, 650);
      return () => window.clearTimeout(timer);
    }
  }, [dbReady, status, onComplete]);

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
      // Fallback reload below
    }
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-[#000000] text-[#ededed] flex flex-col items-center justify-center p-6 select-none">
      <div className="w-full max-w-md rounded-2xl border border-[#1f1f23] bg-[#0a0a0a] p-8 text-center space-y-5">
        <img
          src="/icon.svg"
          alt="ExportSO"
          className="w-14 h-14 mx-auto rounded-xl select-none"
          draggable={false}
        />

        <div className="space-y-1">
          <h1 className="text-lg font-bold tracking-tight text-white">
            Store Order Management
          </h1>
          <p className="text-xs font-mono text-[#737373]">
            ExportSO · D365FO:LOCK · v{__APP_VERSION__}
          </p>
        </div>

        <div className="pt-4 border-t border-[#1c1c1f] text-xs font-mono space-y-2.5">
          {status === 'checking' && (
            <div className="flex items-center justify-center gap-2 text-[#a1a1a1]">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
              <span>Checking for updates...</span>
            </div>
          )}

          {status === 'latest' && (
            <div className="flex items-center justify-center gap-2 text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
              <span>Up to date (v{__APP_VERSION__})</span>
            </div>
          )}

          {status === 'offline' && (
            <div className="flex items-center justify-center gap-2 text-amber-300">
              <WifiOff className="w-4 h-4" />
              <span>Offline mode</span>
            </div>
          )}

          {status === 'available' && (
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-center gap-2 text-emerald-300">
                <Sparkles className="w-4 h-4" />
                <span>
                  Update available{' '}
                  {nextVersion && nextVersion !== 'latest' ? `v${nextVersion}` : ''}
                </span>
              </div>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleApplyUpdate()}
                  className="h-9 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-sans font-semibold text-xs inline-flex items-center gap-1.5 transition"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Update Now
                </button>
                <button
                  type="button"
                  onClick={onComplete}
                  className="h-9 px-4 rounded-lg border border-[#2e2e33] bg-[#121215] hover:bg-[#1a1a1e] text-[#ededed] font-sans font-medium text-xs transition"
                >
                  Skip
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-center gap-1.5 text-[10px] font-mono text-[#525252] whitespace-nowrap">
          <span className="text-emerald-400">1. Update</span>
          <span>›</span>
          <span>2. Import</span>
          <span>›</span>
          <span>3. Mode</span>
          <span>›</span>
          <span>4. Order</span>
          <span>›</span>
          <span>5. Export</span>
        </div>
      </div>
    </div>
  );
}
