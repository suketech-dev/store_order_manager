import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  FileSpreadsheet,
  Keyboard,
  Loader2,
  Lock,
  MousePointerClick,
  RefreshCw,
  ShieldCheck,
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
      className="min-h-screen bg-[#000000] text-[#ededed] flex flex-col select-none"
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
      {/* Top Enterprise Header Bar (Amadeus-inspired clean split header) */}
      <header className="h-12 border-b border-[#1f1f1f] bg-[#0a0a0a] px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/icon.svg"
            alt="OrderDesk"
            className="w-7 h-7 rounded-lg shrink-0 select-none"
            draggable={false}
          />
          <div className="flex items-baseline gap-2 min-w-0">
            <span className="text-sm font-bold tracking-tight text-white">OrderDesk</span>
            <span className="text-[11px] font-mono text-[#737373] hidden sm:inline">
              v{__APP_VERSION__}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 text-[11px] shrink-0">
          <div className="hidden md:flex items-center gap-1.5 font-mono text-[#525252] whitespace-nowrap">
            <span className="text-emerald-400">Splash</span>
            <span>›</span>
            <span className="text-white font-semibold">Home</span>
            <span>›</span>
            <span>Order</span>
          </div>

          {status === 'checking' && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[#242424] bg-[#111111] text-[#a1a1a1]">
              <Loader2 className="w-3 h-3 animate-spin text-emerald-400" />
              Checking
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

      {/* Main Centered Gateway Frame (inspired by Amadeus Selling Platform Connect login card) */}
      <main className="flex-1 flex flex-col items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-4xl space-y-4 view-animate">
          {/* Optional Alert Strip (analogous to Amadeus Security Alert bar) */}
          {status === 'available' ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
              <span className="inline-flex items-center gap-2">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>
                  New version available{' '}
                  {nextVersion && nextVersion !== 'latest' ? `(v${nextVersion})` : ''}. Update now
                  for the latest improvements.
                </span>
              </span>
              <button
                type="button"
                onClick={() => void handleApplyUpdate()}
                className="font-semibold text-white underline underline-offset-2 hover:text-emerald-200 transition"
              >
                Update Now
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-[#1f1f1f] bg-[#0a0a0a] px-4 py-2 text-[11px] text-[#8a8a8a]">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>
                  D365FO XML Template Protection active — only <strong className="text-[#ededed]">Qty</strong> cells can be modified.
                </span>
              </span>
              <span className="font-mono text-amber-300/90 hidden sm:inline-flex items-center gap-1 shrink-0">
                <Lock className="w-3 h-3" /> QTY ONLY
              </span>
            </div>
          )}

          {/* Split-Panel Gateway Card */}
          <div className="grid grid-cols-1 md:grid-cols-12 rounded-xl border border-[#1f1f1f] bg-[#0a0a0a] overflow-hidden">
            {/* LEFT PANEL — Sign-in Style Launch Form (Import + Mode + Enter) */}
            <section className="md:col-span-5 p-5 sm:p-6 border-b md:border-b-0 md:border-r border-[#1f1f1f] flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="border-b border-[#1c1c1f] pb-3">
                  <h1 className="text-base font-bold text-white">Launch Workspace</h1>
                  <p className="text-xs text-[#737373] mt-0.5">
                    Select templates and interface mode to begin.
                  </p>
                </div>

                {/* Field 1: Template Files */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-medium text-[#a1a1a1] flex items-center justify-between">
                    <span>Template Files (.xlsx)</span>
                    {hasExisting && (
                      <span className="font-mono text-emerald-400">{templates.length} loaded</span>
                    )}
                  </label>
                  <button
                    type="button"
                    onClick={onPickFiles}
                    className={`w-full h-10 px-3 rounded-lg border border-dashed text-xs font-medium inline-flex items-center justify-between gap-2 transition ${
                      dragging
                        ? 'border-emerald-400 bg-emerald-500/10 text-emerald-300'
                        : 'border-[#2e2e33] bg-[#111111] hover:border-emerald-500/50 hover:bg-[#141416] text-[#ededed]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      <UploadCloud className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span className="truncate">
                        {hasExisting ? 'Import or replace files' : 'Select or drop .xlsx files'}
                      </span>
                    </span>
                    <span className="text-[11px] font-mono text-[#737373] shrink-0">Browse</span>
                  </button>
                </div>

                {/* Field 2: Mode Selector (Duty Code style) */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium text-[#a1a1a1] flex items-center justify-between">
                    <span>Interface Mode</span>
                    <span className="text-[#525252]">Session-locked</span>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedMode('graphic')}
                      className={`w-full px-3 py-2.5 rounded-lg border text-left flex items-center justify-between gap-2 transition ${
                        selectedMode === 'graphic'
                          ? 'border-emerald-500/70 bg-emerald-500/10 text-white'
                          : 'border-[#242424] bg-[#0f0f10] hover:border-[#3a3a40] text-[#a1a1a1]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5 min-w-0">
                        <MousePointerClick
                          className={`w-4 h-4 shrink-0 ${
                            selectedMode === 'graphic' ? 'text-emerald-400' : 'text-[#737373]'
                          }`}
                        />
                        <span className="min-w-0">
                          <span className="block text-xs font-semibold">Graphic Mode</span>
                          <span className="block text-[11px] text-[#737373]">Order · Export File</span>
                        </span>
                      </span>
                      <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#18181b] text-[#d4d4d4] shrink-0">
                        1 · GUI
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedMode('cryptic')}
                      className={`w-full px-3 py-2.5 rounded-none border text-left flex items-center justify-between gap-2 transition ${
                        selectedMode === 'cryptic'
                          ? 'border-white/80 bg-[#141414] text-white'
                          : 'border-[#242424] bg-[#050505] hover:border-[#3a3a40] text-[#a1a1a1]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5 min-w-0">
                        <Terminal
                          className={`w-4 h-4 shrink-0 ${
                            selectedMode === 'cryptic' ? 'text-white' : 'text-[#737373]'
                          }`}
                        />
                        <span className="min-w-0">
                          <span className="block text-xs font-semibold font-mono">Cryptic Mode</span>
                          <span className="block text-[11px] font-mono text-[#737373]">
                            Full-screen · KB-Only
                          </span>
                        </span>
                      </span>
                      <span className="text-[11px] font-mono px-1.5 py-0.5 bg-[#18181b] text-[#d4d4d4] shrink-0">
                        2 · CMD
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Primary Launch Button */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => onSelectMode(selectedMode)}
                  className={`w-full h-10 px-4 text-xs font-semibold inline-flex items-center justify-center gap-2 transition ${
                    selectedMode === 'graphic'
                      ? 'rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black'
                      : 'rounded-none bg-white hover:bg-[#e5e5e5] text-black font-mono'
                  }`}
                >
                  <span>
                    {selectedMode === 'graphic' ? 'Open Graphic Mode' : 'OPEN CRYPTIC TERMINAL'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <p className="text-[11px] text-[#525252] text-center">
                  Press <kbd className="font-mono text-[#8a8a8a]">1</kbd> or{' '}
                  <kbd className="font-mono text-[#8a8a8a]">2</kbd> to launch directly · Close &amp; reopen to switch
                </p>
              </div>
            </section>

            {/* RIGHT PANEL — Welcome / Saved Workspace Readiness Overview */}
            <section className="md:col-span-7 p-5 sm:p-6 bg-[#070708] flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-[#1c1c1f] pb-3">
                  <h2 className="text-base font-bold text-white">Welcome to OrderDesk</h2>
                  <span className="text-[11px] font-mono text-[#737373]">
                    {hasExisting ? 'READY' : 'EMPTY'}
                  </span>
                </div>

                {/* Summary Panel */}
                {hasExisting ? (
                  <div className="space-y-4">
                    <div className="rounded-lg border border-[#1f1f1f] bg-[#0d0d0f] p-4 space-y-3">
                      <div className="flex items-center gap-2 text-xs text-emerald-400 font-medium">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span className="truncate">{storeInfo}</span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#1c1c1f]">
                        <div>
                          <div className="text-[11px] text-[#737373]">Templates</div>
                          <div className="text-lg font-bold font-mono text-white tabular-nums">
                            {templates.length}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[#737373]">Ordered SKUs</div>
                          <div className="text-lg font-bold font-mono text-emerald-400 tabular-nums">
                            {orderedSkus}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[#737373]">Total Units</div>
                          <div className="text-lg font-bold font-mono text-white tabular-nums">
                            {totalUnits.toLocaleString()}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[11px] font-medium text-[#737373]">
                        Active Templates (Saved in IndexedDB)
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {sorted.map((tpl) => {
                          const tplUnits = tpl.items.reduce((s, it) => s + itemTotal(it), 0);
                          return (
                            <span
                              key={tpl.id}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#222226] bg-[#0f0f12] text-[11px] font-mono text-[#d4d4d4]"
                            >
                              <FileSpreadsheet className="w-3 h-3 text-[#737373]" />
                              <span>{tpl.id}</span>
                              {tplUnits > 0 && (
                                <span className="text-emerald-400">{tplUnits}</span>
                              )}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>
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
                    className={`rounded-lg border border-dashed p-6 sm:p-8 text-center cursor-pointer transition space-y-2.5 ${
                      dragging
                        ? 'border-emerald-400 bg-emerald-500/10'
                        : 'border-[#262626] bg-[#0d0d0f] hover:border-emerald-500/40'
                    }`}
                  >
                    <UploadCloud className="w-8 h-8 mx-auto text-emerald-400/90" />
                    <div className="text-sm font-semibold text-white">
                      Drop your ExportSO files here
                    </div>
                    <p className="text-xs text-[#737373] max-w-sm mx-auto">
                      Supports multiple <span className="font-mono text-[#a1a1a1]">.xlsx</span>,{' '}
                      <span className="font-mono text-[#a1a1a1]">.xls</span>, and{' '}
                      <span className="font-mono text-[#a1a1a1]">.json</span> backup files while
                      preserving original D365FO filenames and XML structure.
                    </p>
                  </div>
                )}
              </div>

              <p className="text-xs text-[#737373] leading-relaxed">
                OrderDesk is an offline-first weekly order workspace built for retail stores using
                Microsoft Dynamics 365 Finance &amp; Operations templates.
              </p>
            </section>
          </div>

          {/* Bottom 4-Column Feature Strip (analogous to Amadeus "Why Selling Platform Connect") */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-1">
            <div className="rounded-lg border border-[#1a1a1d] bg-[#0a0a0a] p-3.5 space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                XML Protected
              </div>
              <p className="text-[11px] text-[#737373] leading-snug">
                Patches only Qty &amp; Totals; keeps original D365FO format.
              </p>
            </div>
            <div className="rounded-lg border border-[#1a1a1d] bg-[#0a0a0a] p-3.5 space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                <WifiOff className="w-3.5 h-3.5 text-sky-400" />
                Offline-First
              </div>
              <p className="text-[11px] text-[#737373] leading-snug">
                Auto-saves drafts locally in IndexedDB with zero downtime.
              </p>
            </div>
            <div className="rounded-lg border border-[#1a1a1d] bg-[#0a0a0a] p-3.5 space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                <Keyboard className="w-3.5 h-3.5 text-amber-300" />
                Dual Mode
              </div>
              <p className="text-[11px] text-[#737373] leading-snug">
                Choose Graphic (GUI) or KB-only Cryptic Terminal (CMD).
              </p>
            </div>
            <div className="rounded-lg border border-[#1a1a1d] bg-[#0a0a0a] p-3.5 space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                Fast Export
              </div>
              <p className="text-[11px] text-[#737373] leading-snug">
                Download separate .xlsx files or one combined .zip archive.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#161618] bg-[#050505] px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#525252]">
        <span>OrderDesk · Weekly Store Order Workspace</span>
        <span className="font-mono">v{__APP_VERSION__} · Session-Locked</span>
      </footer>
    </div>
  );
}
