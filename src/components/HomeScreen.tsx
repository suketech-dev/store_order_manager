import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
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
import { itemHasInvalidMult, itemTotal, sortTemplates } from '../utils/orderMath';

interface HomeScreenProps {
  templates: OrderTemplate[];
  storeInfo: string;
  defaultMode?: InterfaceMode;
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
  defaultMode = 'graphic',
  onPickFiles,
  onDropFiles,
  onSelectMode,
}: HomeScreenProps) {
  const [dragging, setDragging] = useState(false);
  const [selectedMode, setSelectedMode] = useState<InterfaceMode>(defaultMode);
  const [status, setStatus] = useState<UpdateStatus>('checking');
  const [nextVersion, setNextVersion] = useState<string | null>(null);
  const mountedAtRef = useRef<number>(Date.now());
  const dragDepthRef = useRef<number>(0);

  const hasExisting = templates.length > 0;
  const sorted = sortTemplates(templates);
  const orderedSkus = templates.reduce(
    (sum, tpl) => sum + tpl.items.filter((it) => itemTotal(it) > 0).length,
    0,
  );
  const invalidMultCount = templates.reduce(
    (sum, tpl) => sum + tpl.items.filter((it) => itemHasInvalidMult(it)).length,
    0,
  );
  const totalUnits = templates.reduce(
    (sum, tpl) => sum + tpl.items.reduce((s, it) => s + itemTotal(it), 0),
    0,
  );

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
        if (reg?.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        await reg?.update();
      }
    } catch {
      // Fallback reload below
    }
    window.location.reload();
  };

  return (
    <div
      className="h-[100dvh] w-screen overflow-hidden bg-[#ffffff] text-[#111827] flex flex-col select-none"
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
      {/* Top Blue Brand Bar (#4495d4) */}
      <header className="h-11 bg-[#4495d4] border-b border-[#357db5] px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-2.5">
          <img
            src="/icon.svg"
            alt="OrderDesk"
            className="w-6 h-6 rounded shrink-0 select-none"
            draggable={false}
          />
          <span className="text-sm font-bold tracking-tight text-[#ffffff]">OrderDesk</span>
          <span className="text-[11px] font-mono text-[#ffffff]/75">v{__APP_VERSION__}</span>
        </div>

        <div className="flex items-center gap-2 text-[11px] shrink-0">
          {status === 'checking' && (
            <span className="inline-flex items-center gap-1.5 text-[#ffffff]/90">
              <Loader2 className="w-3 h-3 animate-spin" />
              Checking
            </span>
          )}
          {status === 'latest' && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#5b9e4d] text-[#ffffff] font-semibold">
              <CheckCircle2 className="w-3 h-3" />
              Up to date
            </span>
          )}
          {status === 'offline' && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#de5833] text-[#ffffff] font-semibold">
              <WifiOff className="w-3 h-3" />
              Offline
            </span>
          )}
          {status === 'available' && (
            <button
              type="button"
              onClick={() => void handleApplyUpdate()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#e37151] hover:bg-[#de5833] text-[#ffffff] font-semibold transition"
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
        {/* LEFT — Clean White Launch Form */}
        <section className="md:col-span-5 lg:col-span-4 border-b md:border-b-0 md:border-r border-[#e5e5e5] bg-[#ffffff] p-6 sm:p-10 flex flex-col justify-center">
          <div className="w-full max-w-sm mx-auto space-y-6">
            <div className="flex items-baseline justify-between gap-2">
              <h1 className="text-xl font-bold tracking-tight text-[#111827]">Launch</h1>
              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#e37151]">
                <Lock className="w-3 h-3" /> QTY ONLY
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-[#64748b]">Templates</div>
              <button
                type="button"
                onClick={onPickFiles}
                className={`w-full h-11 px-3.5 rounded-lg border border-dashed text-xs font-medium inline-flex items-center justify-between gap-2 transition ${
                  dragging
                    ? 'border-[#5b9e4d] bg-[#5b9e4d]/10 text-[#5b9e4d]'
                    : 'border-[#e5e5e5] bg-[#f7f8fa] hover:border-[#4495d4] hover:bg-[#eef5fb] text-[#111827]'
                }`}
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <UploadCloud className="w-4 h-4 text-[#4495d4] shrink-0" />
                  <span className="truncate">
                    {hasExisting ? `${templates.length} files loaded` : 'Select .xlsx files'}
                  </span>
                </span>
                <span className="text-[11px] font-mono text-[#4495d4] font-semibold shrink-0">
                  {hasExisting ? 'Replace' : 'Browse'}
                </span>
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-[#64748b]">Mode</div>
              <div className="grid grid-cols-1 gap-2" role="radiogroup" aria-label="Workspace mode">
                <button
                  type="button"
                  role="radio"
                  aria-checked={selectedMode === 'graphic'}
                  onClick={() => setSelectedMode('graphic')}
                  className={`w-full px-3.5 py-3 rounded-lg border-2 text-left flex items-center justify-between gap-2 transition ${
                    selectedMode === 'graphic'
                      ? 'border-[#4495d4] bg-[#4495d4]/8 text-[#111827]'
                      : 'border-[#e5e5e5] bg-[#ffffff] hover:border-[#4495d4]/60 text-[#475569]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <MousePointerClick
                      className={`w-4 h-4 ${
                        selectedMode === 'graphic' ? 'text-[#4495d4]' : 'text-[#94a3b8]'
                      }`}
                    />
                    <span className="flex flex-col">
                      <span className="text-xs font-bold">Graphic Mode</span>
                      <span className="text-[11px] text-[#64748b] font-normal">Menus, buttons &amp; inputs</span>
                    </span>
                  </span>
                  <span className="text-[11px] font-mono font-bold text-[#4495d4]">1 · GUI</span>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={selectedMode === 'cryptic'}
                  onClick={() => setSelectedMode('cryptic')}
                  className={`w-full px-3.5 py-3 rounded-none border-2 text-left flex items-center justify-between gap-2 transition ${
                    selectedMode === 'cryptic'
                      ? 'border-[#111827] bg-[#111827] text-[#ffffff]'
                      : 'border-[#e5e5e5] bg-[#ffffff] hover:border-[#111827]/60 text-[#475569]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Terminal
                      className={`w-4 h-4 ${
                        selectedMode === 'cryptic' ? 'text-[#5b9e4d]' : 'text-[#94a3b8]'
                      }`}
                    />
                    <span className="flex flex-col">
                      <span className="text-xs font-bold font-mono">Cryptic Mode</span>
                      <span
                        className={`text-[11px] font-normal ${
                          selectedMode === 'cryptic' ? 'text-[#e5e5e5]' : 'text-[#64748b]'
                        }`}
                      >
                        Fast CLI · Multi-step (;)
                      </span>
                    </span>
                  </span>
                  <span className="text-[11px] font-mono font-bold">2 · CMD</span>
                </button>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => onSelectMode(selectedMode)}
                className={`w-full h-11 px-4 text-xs font-bold inline-flex items-center justify-center gap-2 transition ${
                  selectedMode === 'graphic'
                    ? 'rounded-lg bg-[#e37151] hover:bg-[#de5833] text-[#ffffff]'
                    : 'rounded-none bg-[#4495d4] hover:bg-[#357db5] text-[#ffffff] font-mono'
                }`}
              >
                <span>{selectedMode === 'graphic' ? 'Open Order' : 'OPEN TERMINAL'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <p className="text-[11px] text-[#64748b] text-center">
                ↑↓ select · 1 / 2 instant launch · Enter open
              </p>
            </div>
          </div>
        </section>

        {/* RIGHT — Clean Workspace Summary / Drop Panel */}
        <section className="md:col-span-7 lg:col-span-8 bg-[#f4f6f8] p-6 sm:p-10 flex flex-col items-center justify-center">
          <div className="w-full max-w-xl space-y-6">
            {hasExisting ? (
              <>
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-2xl font-bold tracking-tight text-[#111827] break-words">
                      {storeInfo.split(' · ')[1] ?? storeInfo}
                    </h2>
                    {storeInfo.includes(' · ') && (
                      <p className="mt-1.5 text-sm text-[#475569] tabular-nums">
                        {storeInfo.split(' · ').filter((_, i) => i !== 1).join(' · ')}
                      </p>
                    )}
                  </div>

                  {invalidMultCount > 0 && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[#de5833]/35 bg-[#de5833]/10 text-[#de5833] text-[11px] font-semibold tabular-nums">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      {invalidMultCount} Invalid Mult
                    </span>
                  )}
                </div>

                <div className="rounded-xl border border-[#e5e5e5] bg-[#ffffff] overflow-auto max-h-[60vh]">
                  <table className="w-full text-sm tabular-nums">
                    <thead className="sticky top-0 bg-[#f7f8fa] text-xs text-[#64748b]">
                      <tr>
                        <th className="px-4 py-2 text-left font-semibold">Template</th>
                        <th className="px-4 py-2 text-right font-semibold">Ordered items</th>
                        <th className="px-4 py-2 text-right font-semibold">Units</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sorted.map((tpl) => {
                        const count = tpl.items.filter((it) => itemTotal(it) > 0).length;
                        const units = tpl.items.reduce((s, it) => s + itemTotal(it), 0);
                        return (
                          <tr
                            key={tpl.id}
                            className={`border-t border-[#e5e5e5] ${units > 0 ? 'bg-[#f3faf1] text-[#111827] font-semibold' : 'text-[#64748b]'}`}
                          >
                            <td className="px-4 py-2 text-left font-bold text-[#2874a6]">{tpl.id}</td>
                            <td className="px-4 py-2 text-right">{count} / {tpl.items.length}</td>
                            <td className="px-4 py-2 text-right">{units.toLocaleString()}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot className="sticky bottom-0 bg-[#f7f8fa] font-bold text-[#111827]">
                      <tr className="border-t-2 border-[#e5e5e5]">
                        <td className="px-4 py-2.5 text-left">{templates.length} templates</td>
                        <td className="px-4 py-2.5 text-right">{orderedSkus} items</td>
                        <td className="px-4 py-2.5 text-right">{totalUnits.toLocaleString()}</td>
                      </tr>
                    </tfoot>
                  </table>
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
                className={`rounded-xl border-2 border-dashed p-12 text-center cursor-pointer transition space-y-3 bg-[#ffffff] shadow-sm ${
                  dragging
                    ? 'border-[#5b9e4d] bg-[#5b9e4d]/5'
                    : 'border-[#e5e5e5] hover:border-[#4495d4]'
                }`}
              >
                <UploadCloud className="w-9 h-9 mx-auto text-[#4495d4]" />
                <div className="text-base font-bold text-[#111827]">Drop .xlsx files here</div>
                <p className="text-xs text-[#64748b]">D365FO ExportSO templates</p>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
