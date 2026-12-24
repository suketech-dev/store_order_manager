import { useEffect, useState } from 'react';
import {
  ArrowRight,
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
  const [selectedMode, setSelectedMode] = useState<InterfaceMode>('graphic');
  const [status, setStatus] = useState<UpdateStatus>('checking');
  const [nextVersion, setNextVersion] = useState<string | null>(null);

  const hasExisting = templates.length > 0;
  const sorted = sortTemplates(templates);
  const orderedSkus = templates.reduce(
    (sum, tpl) => sum + tpl.items.filter((it) => itemTotal(it) > 0).length,
    0,
  );
  const totalUnits = templates.reduce(
    (sum, tpl) => sum + tpl.items.reduce((s, it) => s + itemTotal(it), 0),
    0,
  );

  // Non-blocking update check inside Home Screen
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

  // Keyboard shortcuts: 1 = Graphic, 2 = Cryptic, Enter = Launch selected mode
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === '1') {
        e.preventDefault();
        setSelectedMode('graphic');
        onSelectMode('graphic');
      } else if (e.key === '2') {
        e.preventDefault();
        setSelectedMode('cryptic');
        onSelectMode('cryptic');
      } else if (e.key === 'Enter' && tag !== 'BUTTON') {
        e.preventDefault();
        onSelectMode(selectedMode);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onSelectMode, selectedMode]);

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
    <div
      className="h-[100dvh] w-screen overflow-hidden bg-[#000000] text-[#ededed] flex flex-col select-none"
      onDragEnter={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragOver={(e) => e.preventDefault()}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        if (e.dataTransfer.files?.length) onDropFiles(e.dataTransfer.files);
      }}
    >
      {/* Unified Minimal Top Bar (h-11) */}
      <header className="h-11 border-b border-[#1f1f1f] bg-[#0a0a0a] px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-2.5">
          <img
            src="/icon.svg"
            alt="OrderDesk"
            className="w-6 h-6 rounded-md shrink-0 select-none"
            draggable={false}
          />
          <span className="text-sm font-bold tracking-tight text-white">OrderDesk</span>
          <span className="text-[11px] font-mono text-[#737373]">v{__APP_VERSION__}</span>
        </div>

        <div className="flex items-center gap-2 text-[11px] shrink-0">
          {status === 'checking' && (
            <span className="inline-flex items-center gap-1.5 text-[#a1a1a1]">
              <Loader2 className="w-3 h-3 animate-spin text-emerald-400" />
              Checking
            </span>
          )}
          {status === 'latest' && (
            <span className="inline-flex items-center gap-1.5 text-emerald-400">
              <CheckCircle2 className="w-3 h-3" />
              Up to date
            </span>
          )}
          {status === 'offline' && (
            <span className="inline-flex items-center gap-1.5 text-amber-300">
              <WifiOff className="w-3 h-3" />
              Offline
            </span>
          )}
          {status === 'available' && (
            <button
              type="button"
              onClick={() => void handleApplyUpdate()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500 hover:bg-emerald-400 text-black font-semibold transition"
            >
              <Sparkles className="w-3 h-3" />
              <span>
                Update {nextVersion && nextVersion !== 'latest' ? `v${nextVersion}` : 'Now'}
              </span>
              <RefreshCw className="w-3 h-3" />
            </button>
          )}
        </div>
      </header>

      {/* Full-Screen Split Gateway */}
      <main className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 overflow-y-auto md:overflow-hidden">
        {/* LEFT — Launch Controls */}
        <section className="md:col-span-5 lg:col-span-4 border-b md:border-b-0 md:border-r border-[#1f1f1f] bg-[#0a0a0a] p-6 sm:p-10 flex flex-col justify-center">
          <div className="w-full max-w-sm mx-auto space-y-6">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">Launch</h1>
            </div>

            {/* Template Files */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-[#8a8a8a] flex items-center justify-between">
                <span>Templates</span>
                <span className="inline-flex items-center gap-1 font-mono text-amber-300/90">
                  <Lock className="w-3 h-3" /> QTY ONLY
                </span>
              </div>
              <button
                type="button"
                onClick={onPickFiles}
                className={`w-full h-11 px-3.5 rounded-lg border border-dashed text-xs font-medium inline-flex items-center justify-between gap-2 transition ${
                  dragging
                    ? 'border-emerald-400 bg-emerald-500/10 text-emerald-300'
                    : 'border-[#2e2e33] bg-[#111111] hover:border-emerald-500/50 text-[#ededed]'
                }`}
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <UploadCloud className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="truncate">
                    {hasExisting ? `${templates.length} files loaded` : 'Select .xlsx files'}
                  </span>
                </span>
                <span className="text-[11px] font-mono text-[#737373] shrink-0">
                  {hasExisting ? 'Replace' : 'Browse'}
                </span>
              </button>
            </div>

            {/* Mode Selector */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-[#8a8a8a]">Mode</div>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedMode('graphic')}
                  className={`w-full px-3.5 py-3 rounded-lg border text-left flex items-center justify-between gap-2 transition ${
                    selectedMode === 'graphic'
                      ? 'border-emerald-500/70 bg-emerald-500/10 text-white'
                      : 'border-[#222226] bg-[#0f0f10] hover:border-[#3a3a40] text-[#a1a1a1]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <MousePointerClick
                      className={`w-4 h-4 ${
                        selectedMode === 'graphic' ? 'text-emerald-400' : 'text-[#737373]'
                      }`}
                    />
                    <span className="flex flex-col">
                      <span className="text-xs font-semibold">Graphic Mode</span>
                      <span className="text-[11px] text-[#737373] font-normal">Menus, buttons &amp; inputs</span>
                    </span>
                  </span>
                  <span className="text-[11px] font-mono text-[#a1a1a1]">1 · GUI</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedMode('cryptic')}
                  className={`w-full px-3.5 py-3 rounded-none border text-left flex items-center justify-between gap-2 transition ${
                    selectedMode === 'cryptic'
                      ? 'border-white/80 bg-[#141414] text-white'
                      : 'border-[#222226] bg-[#050505] hover:border-[#3a3a40] text-[#a1a1a1]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Terminal
                      className={`w-4 h-4 ${
                        selectedMode === 'cryptic' ? 'text-white' : 'text-[#737373]'
                      }`}
                    />
                    <span className="flex flex-col">
                      <span className="text-xs font-semibold font-mono">Cryptic Mode</span>
                      <span className="text-[11px] text-[#737373] font-normal">Fast CLI · Multi-step (;)</span>
                    </span>
                  </span>
                  <span className="text-[11px] font-mono text-[#a1a1a1]">2 · CMD</span>
                </button>
              </div>
            </div>

            {/* Primary CTA */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => onSelectMode(selectedMode)}
                className={`w-full h-11 px-4 text-xs font-semibold inline-flex items-center justify-center gap-2 transition ${
                  selectedMode === 'graphic'
                    ? 'rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black'
                    : 'rounded-none bg-white hover:bg-[#e5e5e5] text-black font-mono'
                }`}
              >
                <span>
                  {selectedMode === 'graphic' ? 'Open Order' : 'OPEN TERMINAL'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <p className="text-[11px] text-[#525252] text-center">
                Press 1 / 2 to launch · Session-locked
              </p>
            </div>
          </div>
        </section>

        {/* RIGHT — Clean Workspace Overview */}
        <section className="md:col-span-7 lg:col-span-8 bg-[#000000] p-6 sm:p-10 flex flex-col items-center justify-center">
          <div className="w-full max-w-xl space-y-6">
            {hasExisting ? (
              <>
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-2 text-xs text-emerald-400 font-medium">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Ready</span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold text-white break-words">
                    {storeInfo}
                  </h2>
                </div>

                <div className="grid grid-cols-3 gap-6 py-5 border-y border-[#1a1a1d]">
                  <div>
                    <div className="text-[11px] text-[#737373]">Templates</div>
                    <div className="text-2xl font-bold font-mono text-white tabular-nums mt-0.5">
                      {templates.length}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#737373]">Ordered</div>
                    <div className="text-2xl font-bold font-mono text-emerald-400 tabular-nums mt-0.5">
                      {orderedSkus}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#737373]">Units</div>
                    <div className="text-2xl font-bold font-mono text-white tabular-nums mt-0.5">
                      {totalUnits.toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {sorted.map((tpl) => {
                    const tplUnits = tpl.items.reduce((s, it) => s + itemTotal(it), 0);
                    return (
                      <span
                        key={tpl.id}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#1f1f1f] bg-[#0a0a0a] text-[11px] font-mono text-[#d4d4d4]"
                      >
                        <span>{tpl.id}</span>
                        {tplUnits > 0 && <span className="text-emerald-400">{tplUnits}</span>}
                      </span>
                    );
                  })}
                </div>
              </>
            ) : (
              <div
                onClick={onPickFiles}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onPickFiles();
                  }
                }}
                className={`rounded-xl border border-dashed p-12 text-center cursor-pointer transition space-y-3 ${
                  dragging
                    ? 'border-emerald-400 bg-emerald-500/10'
                    : 'border-[#242424] bg-[#050505] hover:border-emerald-500/40'
                }`}
              >
                <UploadCloud className="w-9 h-9 mx-auto text-emerald-400/90" />
                <div className="text-base font-semibold text-white">Drop .xlsx files here</div>
                <p className="text-xs text-[#737373]">D365FO ExportSO templates</p>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
