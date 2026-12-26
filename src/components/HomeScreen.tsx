import { isPeriodEnded } from '../utils/period';
import { TemplateFileManager } from '../shared/TemplateFileManager';
import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Laptop,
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
import { itemHasInvalidMult } from '../utils/orderMath';

interface HomeScreenProps {
  templates: OrderTemplate[];
  storeInfo: string;
  defaultMode?: InterfaceMode;
  onPickFiles: () => void;
  onDropFiles: (files: FileList) => void;
  onSelectMode: (mode: InterfaceMode) => void;
  lastSavedAt?: string | null;
  onClearTemplateQty?: (tplId: string) => void;
  onDeleteTemplate?: (tplId: string) => void;
  onClearAll?: () => void;
  onExportSeparateXlsx?: () => void;
  onExportCombinedZip?: () => void;
}

type UpdateStatus = 'checking' | 'available' | 'latest' | 'offline' | 'unknown';

interface VersionPayload {
  version?: string;
}

export function HomeScreen({
  templates,
  storeInfo,
  defaultMode = 'graphic',
  onPickFiles,
  onDropFiles,
  onSelectMode,
  lastSavedAt = null,
  onClearTemplateQty,
  onDeleteTemplate,
  onClearAll,
  onExportSeparateXlsx,
  onExportCombinedZip,
}: HomeScreenProps) {
  const [dragging, setDragging] = useState(false);
  const [selectedMode, setSelectedMode] = useState<InterfaceMode>(defaultMode);
  const [status, setStatus] = useState<UpdateStatus>('checking');
  const [nextVersion, setNextVersion] = useState<string | null>(null);
  const mountedAtRef = useRef<number>(Date.now());
  const dragDepthRef = useRef<number>(0);

  const hasExisting = templates.length > 0;
  const invalidMultCount = templates.reduce(
    (sum, tpl) => sum + tpl.items.filter((it) => itemHasInvalidMult(it)).length,
    0,
  );
  const isStale = isPeriodEnded(storeInfo);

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
          setStatus('unknown');
          return;
        }
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          setStatus('unknown');
          return;
        }
        const data = (await res.json()) as VersionPayload;
        if (data?.version && data.version !== __APP_VERSION__) {
          setNextVersion(data.version);
          setStatus('available');
          return;
        }
        setStatus(data?.version ? 'latest' : 'unknown');
      } catch {
        if (active) setStatus('unknown');
      }
    };
    void checkForUpdates();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.repeat || Date.now() - mountedAtRef.current < 250) return;

      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedMode((prev) => (prev === 'graphic' ? 'cryptic' : 'graphic'));
      } else if (e.key === '1') {
        e.preventDefault();
        setSelectedMode('graphic');
        if (hasExisting) onSelectMode('graphic');
      } else if (e.key === '2') {
        e.preventDefault();
        setSelectedMode('cryptic');
        if (hasExisting) onSelectMode('cryptic');
      } else if (e.key === 'Enter' && tag !== 'BUTTON' && hasExisting) {
        e.preventDefault();
        onSelectMode(selectedMode);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hasExisting, onSelectMode, selectedMode]);

  const handleApplyUpdate = async () => {
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg?.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        await reg?.update();
      }
    } catch {
      // Fallback reload below
    }
    window.location.reload();
  };

  return (
    <>
      {/* Mobile / Narrow-Screen Blocker (< 1024px) */}
      <div className="lg:hidden fixed inset-0 z-50 flex flex-col items-center justify-center p-8 text-center bg-[#ffffff] text-[#111827]">
        <Laptop className="w-10 h-10 text-[#4495d4] mb-4" />
        <h1 className="text-lg font-bold tracking-tight">OrderDesk — Laptop / Desktop Only</h1>
        <p className="mt-2 text-sm text-[#111827]/70 max-w-xs">
          Please open this workspace on a laptop or desktop screen (width 1024px or wider).
        </p>
      </div>

      {/* Full-Screen Desktop Shell */}
      <div
        className="hidden lg:flex flex-col h-screen w-screen overflow-hidden bg-[#ffffff] text-[#111827] select-none"
        onDragEnter={(e) => {
          e.preventDefault();
          dragDepthRef.current += 1;
          setDragging(true);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={(e) => {
          e.preventDefault();
          dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
          if (dragDepthRef.current === 0) setDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          dragDepthRef.current = 0;
          setDragging(false);
          if (e.dataTransfer.files?.length) onDropFiles(e.dataTransfer.files);
        }}
      >
        {/* Top Blue Brand Bar */}
        <header className="h-11 bg-[#4495d4] border-b border-[#e5e5e5] px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <img
              src="/icon.svg"
              alt="OrderDesk"
              className="w-6 h-6 rounded shrink-0 select-none"
              draggable={false}
            />
            <span className="text-sm font-bold tracking-tight text-[#111827]">OrderDesk</span>
            <span className="text-[11px] font-mono text-[#111827]/75">v{__APP_VERSION__}</span>
          </div>

          <div className="flex items-center gap-2 text-[11px] shrink-0">
            {status === 'checking' && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#ffffff] text-[#111827] font-semibold">
                <Loader2 className="w-3 h-3 animate-spin" />
                Checking
              </span>
            )}
            {status === 'latest' && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#5b9e4d] text-[#111827] font-semibold">
                <CheckCircle2 className="w-3 h-3" />
                Up to date
              </span>
            )}
            {status === 'unknown' && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#ffffff] text-[#111827] font-semibold">
                <AlertTriangle className="w-3 h-3" />
                Update not checked
              </span>
            )}
            {status === 'offline' && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#de5833] text-[#111827] font-semibold">
                <WifiOff className="w-3 h-3" />
                Offline
              </span>
            )}
            {status === 'available' && (
              <button
                type="button"
                onClick={() => void handleApplyUpdate()}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#e37151] hover:bg-[#de5833] text-[#111827] font-semibold transition"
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

        {/* Main Split Gateway */}
        <main className="flex-1 min-h-0 grid grid-cols-12 overflow-hidden">
          {/* LEFT — Clean Launch Controls */}
          <section className="col-span-4 border-r border-[#e5e5e5] bg-[#ffffff] px-8 pt-12 pb-6 flex flex-col overflow-y-auto">
            <div className="w-full max-w-sm mx-auto space-y-6">
              <div className="flex items-baseline justify-between gap-2">
                <h1 className="text-xl font-bold tracking-tight text-[#111827]">Launch</h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#e37151] text-[11px] font-mono font-semibold text-[#111827]">
                  <Lock className="w-3 h-3" /> QTY ONLY
                </span>
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-semibold text-[#111827]/70">Mode</div>
                <div className="grid grid-cols-1 gap-2.5" role="radiogroup" aria-label="Workspace mode">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={selectedMode === 'graphic'}
                    onClick={() => setSelectedMode('graphic')}
                    className={`w-full px-4 py-3.5 rounded-xl border-2 bg-[#ffffff] text-left flex items-center justify-between gap-2 transition ${
                      selectedMode === 'graphic'
                        ? 'border-[#4495d4] text-[#111827]'
                        : 'border-[#e5e5e5] hover:border-[#4495d4]/60 text-[#111827]/75'
                    }`}
                  >
                    <span className="inline-flex items-center gap-3">
                      <MousePointerClick
                        className={`w-4 h-4 shrink-0 ${
                          selectedMode === 'graphic' ? 'text-[#4495d4]' : 'text-[#111827]/50'
                        }`}
                      />
                      <span className="flex flex-col">
                        <span className="text-xs font-bold text-[#111827]">Graphic Mode</span>
                        <span className="text-[11px] text-[#111827]/65 font-normal">
                          Menus, buttons &amp; inputs
                        </span>
                      </span>
                    </span>
                    <span
                      className={`text-[11px] font-mono font-bold ${
                        selectedMode === 'graphic' ? 'text-[#4495d4]' : 'text-[#111827]/50'
                      }`}
                    >
                      1 · GUI
                    </span>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={selectedMode === 'cryptic'}
                    onClick={() => setSelectedMode('cryptic')}
                    className={`w-full px-4 py-3.5 rounded-xl border-2 bg-[#ffffff] text-left flex items-center justify-between gap-2 transition ${
                      selectedMode === 'cryptic'
                        ? 'border-[#111827] text-[#111827]'
                        : 'border-[#e5e5e5] hover:border-[#111827]/60 text-[#111827]/75'
                    }`}
                  >
                    <span className="inline-flex items-center gap-3">
                      <Terminal
                        className={`w-4 h-4 shrink-0 ${
                          selectedMode === 'cryptic' ? 'text-[#111827]' : 'text-[#111827]/50'
                        }`}
                      />
                      <span className="flex flex-col">
                        <span className="text-xs font-bold font-mono text-[#111827]">
                          Cryptic Mode
                        </span>
                        <span className="text-[11px] text-[#111827]/65 font-normal">
                          Fast CLI · Multi-step (;)
                        </span>
                      </span>
                    </span>
                    <span
                      className={`text-[11px] font-mono font-bold ${
                        selectedMode === 'cryptic' ? 'text-[#111827]' : 'text-[#111827]/50'
                      }`}
                    >
                      2 · CMD
                    </span>
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={!hasExisting}
                onClick={() => onSelectMode(selectedMode)}
                className={`w-full h-11 px-5 rounded-full text-xs font-bold inline-flex items-center justify-center gap-2 transition ${
                  !hasExisting
                    ? 'bg-[#e5e5e5] text-[#111827]/50 cursor-not-allowed'
                    : selectedMode === 'graphic'
                      ? 'bg-[#4495d4] hover:opacity-90 text-[#111827]'
                      : 'bg-[#111827] hover:opacity-90 text-[#ffffff] font-mono'
                }`}
              >
                <span>{selectedMode === 'graphic' ? 'Open Order' : 'Open Terminal'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </section>

          {/* RIGHT — Workspace File Hub / Full-Height Empty Dropzone */}
          <section className="col-span-8 bg-[#ffffff] px-8 pt-12 pb-6 flex flex-col min-h-0 overflow-hidden">
            {hasExisting ? (
              <div className="w-full flex-1 min-h-0 flex flex-col space-y-4">
                <div className="flex flex-wrap items-end justify-between gap-3 shrink-0">
                  <div className="min-w-0">
                    <h2 className="text-2xl font-bold tracking-tight text-[#111827] break-words">
                      {storeInfo.split(' · ')[1] ?? storeInfo}
                    </h2>
                    {storeInfo.includes(' · ') && (
                      <p className="mt-1 text-sm text-[#111827]/70 tabular-nums">
                        {storeInfo
                          .split(' · ')
                          .filter((_, i) => i !== 1)
                          .join(' · ')}
                      </p>
                    )}
                  </div>

                  {invalidMultCount > 0 && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#de5833] bg-[#ffffff] text-[#111827] text-[11px] font-semibold tabular-nums">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-[#de5833]" />
                      {invalidMultCount} Invalid Mult
                    </span>
                  )}
                </div>

                {isStale && (
                  <div
                    role="alert"
                    className="flex items-center gap-2 rounded-xl border border-[#e37151] bg-[#ffffff] px-4 py-2.5 text-xs font-semibold text-[#111827] shrink-0"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 text-[#e37151]" />
                    This order period has ended. Check that you loaded the latest template.
                  </div>
                )}

                {onClearTemplateQty && onDeleteTemplate && onClearAll && (
                  <TemplateFileManager
                    templates={templates}
                    lastSavedAt={lastSavedAt}
                    onAddFiles={onPickFiles}
                    onClearTemplateQty={onClearTemplateQty}
                    onDeleteTemplate={onDeleteTemplate}
                    onClearAll={onClearAll}
                    onExportSeparateXlsx={onExportSeparateXlsx}
                    onExportCombinedZip={onExportCombinedZip}
                  />
                )}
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
                className={`flex-1 flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-12 text-center cursor-pointer transition space-y-3 bg-[#ffffff] ${
                  dragging
                    ? 'border-[#5b9e4d] bg-[#5b9e4d]/5'
                    : 'border-[#4495d4] hover:border-[#de5833]'
                }`}
              >
                <UploadCloud className="w-10 h-10 text-[#4495d4]" />
                <div className="text-base font-bold text-[#111827]">Drop .xlsx files here</div>
                <p className="text-xs text-[#111827]/65">D365FO ExportSO templates</p>
              </div>
            )}
          </section>
        </main>

        {/* Bottom Panel */}
        <footer
          aria-label="Home bottom panel"
          className="h-11 border-t border-[#e5e5e5] bg-[#ffffff] px-6 flex items-center justify-between gap-4 shrink-0 text-[11px]"
        >
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full border border-[#e5e5e5] bg-[#ffffff] font-semibold text-[#111827]">
              D365FO Qty Lock
            </span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full border border-[#e5e5e5] bg-[#ffffff] text-[#111827]/75 tabular-nums">
              {hasExisting
                ? `${templates.length} ${templates.length === 1 ? 'file' : 'files'}`
                : 'No files'}
            </span>
            {hasExisting && lastSavedAt && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full border border-[#e5e5e5] bg-[#ffffff] text-[#111827]/75 tabular-nums">
                Saved {lastSavedAt}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full border border-[#e5e5e5] bg-[#ffffff] font-mono text-[#111827]">
              ↑↓ Select
            </span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full border border-[#e5e5e5] bg-[#ffffff] font-mono text-[#111827]">
              1 GUI
            </span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full border border-[#e5e5e5] bg-[#ffffff] font-mono text-[#111827]">
              2 CMD
            </span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full border border-[#e5e5e5] bg-[#ffffff] font-mono text-[#111827]">
              Enter Open
            </span>
          </div>
        </footer>
      </div>
    </>
  );
}
