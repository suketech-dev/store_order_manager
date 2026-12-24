import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Lock,
  MousePointerClick,
  RefreshCw,
  Sparkles,
  Terminal,
  UploadCloud,
  WifiOff,
} from 'lucide-react';
import type { InterfaceMode, OrderTemplate } from '../types/order';
import { itemTotal, sortTemplates } from '../utils/orderMath';

interface HomeScreenProps {
  templates: OrderTemplate[];
  storeInfo: string;
  onPickFiles: () => void;
  onDropFiles: (files: FileList) => void;
  onSelectMode: (mode: InterfaceMode) => void;
}

type UpdateStatus = 'checking' | 'available' | 'latest' | 'offline';

interface VersionPayload {
  version?: string;
}

export function HomeScreen({
  templates,
  storeInfo,
  onPickFiles,
  onDropFiles,
  onSelectMode,
}: HomeScreenProps) {
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState<UpdateStatus>('checking');
  const [nextVersion, setNextVersion] = useState<string | null>(null);

  const hasExisting = templates.length > 0;
  const sorted = sortTemplates(templates);
  const orderedSkus = templates.reduce(
    (sum, tpl) => sum + tpl.items.filter((it) => itemTotal(it) > 0).length,
    0,
  );

  // Silent non-blocking update check inside Home Screen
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

  // Quick keyboard shortcuts: 1 = GUI, 2 = CMD
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === '1') {
        e.preventDefault();
        onSelectMode('graphic');
      } else if (e.key === '2') {
        e.preventDefault();
        onSelectMode('cryptic');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onSelectMode]);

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
    <div className="min-h-screen bg-[#000000] text-[#ededed] flex flex-col items-center justify-center p-5 sm:p-8 select-none">
      <div className="w-full max-w-2xl space-y-4 view-animate">
        {/* Compact 3-Step Flow */}
        <div className="flex items-center justify-center gap-1.5 text-[11px] font-mono text-[#525252] whitespace-nowrap">
          <span className="text-emerald-400">Splash</span>
          <span>›</span>
          <span className="text-white font-semibold">Home</span>
          <span>›</span>
          <span>Order</span>
        </div>

        {/* Brand + Inline Update Status Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1f1f1f] bg-[#0a0a0a] px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/icon.svg"
              alt="OrderDesk"
              className="w-10 h-10 rounded-xl shrink-0 select-none"
              draggable={false}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-white">OrderDesk</h1>
                <span className="text-[11px] font-mono text-[#737373]">v{__APP_VERSION__}</span>
              </div>
              <p className="text-xs text-[#8a8a8a] truncate">
                {hasExisting ? storeInfo : 'Import templates and choose your workspace mode'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 text-[11px]">
            {status === 'checking' && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[#242424] bg-[#111111] text-[#a1a1a1]">
                <Loader2 className="w-3 h-3 animate-spin text-emerald-400" />
                Checking updates
              </span>
            )}
            {status === 'latest' && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 text-emerald-400">
                <CheckCircle2 className="w-3 h-3" />
                Up to date
              </span>
            )}
            {status === 'offline' && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-amber-500/25 bg-amber-500/10 text-amber-300">
                <WifiOff className="w-3 h-3" />
                Offline
              </span>
            )}
            {status === 'available' && (
              <button
                type="button"
                onClick={() => void handleApplyUpdate()}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500 hover:bg-emerald-400 text-black font-semibold transition"
              >
                <Sparkles className="w-3 h-3" />
                <span>
                  Update {nextVersion && nextVersion !== 'latest' ? `v${nextVersion}` : 'Now'}
                </span>
                <RefreshCw className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Section 1: Import / Saved Files */}
        <div
          onDragEnter={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragOver={(e) => e.preventDefault()}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            if (e.dataTransfer.files?.length) onDropFiles(e.dataTransfer.files);
          }}
          className={`w-full rounded-2xl border border-dashed p-5 sm:p-6 transition-all duration-150 ${
            dragging ? 'border-emerald-400 bg-emerald-500/10' : 'border-[#262626] bg-[#0a0a0a]'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold text-white">
                  {hasExisting ? 'Saved Workspace Files' : 'Import ExportSO Files (.xlsx)'}
                </h2>
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-amber-300/90">
                  <Lock className="w-3 h-3" /> QTY ONLY
                </span>
              </div>
              <p className="text-xs text-[#8a8a8a]">
                {hasExisting
                  ? `${templates.length} templates · ${orderedSkus} ordered SKUs — drop new files anytime to replace or add`
                  : 'Drop or select original D365FO template files (.xlsx, .xls, .json)'}
              </p>
            </div>

            <button
              type="button"
              onClick={onPickFiles}
              className="h-9 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-semibold transition inline-flex items-center justify-center gap-2 shrink-0"
            >
              <UploadCloud className="w-4 h-4" />
              {hasExisting ? 'Import New Files' : 'Select Files (.xlsx)'}
            </button>
          </div>

          {hasExisting && (
            <div className="mt-4 pt-3 border-t border-[#1c1c1f] flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px] text-[#a1a1a1]">
              {sorted.map((tpl) => (
                <span key={tpl.id}>{tpl.id}</span>
              ))}
            </div>
          )}
        </div>

        {/* Section 2: Launch Mode (Session Locked) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1 text-[11px] text-[#737373]">
            <span className="font-medium text-[#a1a1a1]">Select Mode to Open Order</span>
            <span>Locked for this session</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onSelectMode('graphic')}
              className="group text-left rounded-xl border border-[#1f1f1f] hover:border-emerald-500/60 bg-[#0a0a0a] p-5 transition flex flex-col gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
            >
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                  <MousePointerClick className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#141418] text-[#a1a1a1]">
                  1 · GUI
                </span>
              </div>
              <div>
                <h3 className="text-sm font-bold text-white group-hover:text-emerald-300 transition">
                  Graphic Mode
                </h3>
                <p className="text-xs text-[#737373] mt-0.5">Order · Export File</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelectMode('cryptic')}
              className="group text-left rounded-none border border-[#1f1f1f] hover:border-white/70 bg-[#050505] p-5 transition flex flex-col gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-none bg-white/10 text-white flex items-center justify-center">
                  <Terminal className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-mono px-2 py-0.5 bg-[#141418] text-[#d4d4d4]">
                  2 · CMD
                </span>
              </div>
              <div>
                <h3 className="text-sm font-bold text-white font-mono">
                  Cryptic Mode
                </h3>
                <p className="text-xs font-mono text-[#737373] mt-0.5">Full-screen · KB-Only</p>
              </div>
            </button>
          </div>
        </div>

        <p className="text-center text-[11px] text-[#525252]">
          Close and reopen the app to switch modes · Press 1 (GUI) or 2 (CMD) to launch
        </p>
      </div>
    </div>
  );
}
