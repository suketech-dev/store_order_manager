import { useEffect } from 'react';
import { Lock, MousePointerClick, Terminal } from 'lucide-react';
import type { InterfaceMode } from '../types/order';

interface ModeSelectScreenProps {
  templateCount: number;
  orderedSkus: number;
  storeInfo: string;
  onSelectMode: (mode: InterfaceMode) => void;
  onBackToImport?: () => void;
}

export function ModeSelectScreen({
  templateCount,
  orderedSkus,
  storeInfo,
  onSelectMode,
  onBackToImport,
}: ModeSelectScreenProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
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

  return (
    <div className="min-h-screen bg-[#000000] text-[#ededed] flex flex-col items-center justify-center p-5 select-none">
      <div className="w-full max-w-2xl space-y-5">
        {/* Unified 5-Step Flow */}
        <div className="flex items-center justify-center gap-1.5 text-[11px] font-mono text-[#525252] whitespace-nowrap">
          <span className="text-emerald-400">1. Update</span>
          <span>›</span>
          <span className="text-emerald-400">2. Import</span>
          <span>›</span>
          <span className="text-white font-semibold">3. Mode</span>
          <span>›</span>
          <span>4. Order</span>
          <span>›</span>
          <span>5. Export</span>
        </div>

        <div className="text-center space-y-1.5">
          <img
            src="/icon.svg"
            alt="ExportSO"
            className="w-11 h-11 mx-auto rounded-xl mb-2 select-none"
            draggable={false}
          />
          <h1 className="text-xl font-bold tracking-tight text-white">
            Select Mode
          </h1>
          <p className="text-xs text-[#737373]">
            Locked for this session. Close and reopen the app to switch.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onSelectMode('graphic')}
            className="group text-left rounded-xl border border-[#222226] hover:border-emerald-500/60 bg-[#0a0a0a] p-5 transition flex flex-col gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
          >
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                <MousePointerClick className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 bg-[#141418] text-[#a1a1a1]">1 · GUI</span>
            </div>
            <div>
              <h2 className="text-base font-bold text-white group-hover:text-emerald-300 transition">Graphic Mode</h2>
              <p className="text-xs text-[#737373] mt-0.5">Order · Export File</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSelectMode('cryptic')}
            className="group text-left rounded-none border border-[#222226] hover:border-white/70 bg-[#050505] p-5 transition flex flex-col gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-none bg-white/10 text-white flex items-center justify-center">
                <Terminal className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 bg-[#141418] text-[#d4d4d4]">2 · CMD</span>
            </div>
            <div>
              <h2 className="text-base font-bold text-white font-mono">Cryptic Mode</h2>
              <p className="text-xs font-mono text-[#737373] mt-0.5">Full-screen · KB-Only</p>
            </div>
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#737373] pt-1">
          <span className="truncate">{storeInfo} · {templateCount} tpl · {orderedSkus} ord</span>
          <div className="flex items-center gap-3 shrink-0">
            {onBackToImport && (
              <button type="button" onClick={onBackToImport} className="text-[#a1a1a1] hover:text-white transition">
                ← Change Files
              </button>
            )}
            <span className="inline-flex items-center gap-1 text-amber-300/90">
              <Lock className="w-3 h-3" /> QTY ONLY
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
