import { useEffect } from 'react';
import { Lock, MousePointerClick, PackageCheck, Terminal } from 'lucide-react';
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
      <div className="w-full max-w-3xl space-y-5">
        <div className="text-center space-y-1.5">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono text-[#737373]">
            <PackageCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Store Order v{__APP_VERSION__}</span>
            <span>·</span>
            <span>{templateCount} templates</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            Select Mode
          </h1>
          <p className="text-xs text-[#737373]">
            Mode is locked for this session. Close and reopen the app to switch.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onSelectMode('graphic')}
            className="group text-left rounded-xl border border-[#262626] hover:border-emerald-500/60 bg-[#0a0a0a] p-5 transition flex flex-col gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
          >
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
                <MousePointerClick className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 border border-[#262626] text-[#a1a1a1]">1 · GUI</span>
            </div>
            <div>
              <h2 className="text-base font-bold text-white group-hover:text-emerald-300 transition">Graphic Mode</h2>
              <p className="text-xs text-[#8a8a8a] mt-0.5">Order · Export File</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSelectMode('cryptic')}
            className="group text-left rounded-none border border-[#262626] hover:border-white/70 bg-[#050505] p-5 transition flex flex-col gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-none bg-white/10 border border-white/25 text-white flex items-center justify-center">
                <Terminal className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 border border-[#333333] text-[#d4d4d4]">2 · CMD</span>
            </div>
            <div>
              <h2 className="text-base font-bold text-white font-mono">Cryptic Mode</h2>
              <p className="text-xs font-mono text-[#8a8a8a] mt-0.5">Full-screen Terminal · KB-100%</p>
            </div>
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#737373] px-1">
          <span className="truncate">{storeInfo} · {orderedSkus} ordered</span>
          <div className="flex items-center gap-3 shrink-0">
            {onBackToImport && (
              <button type="button" onClick={onBackToImport} className="text-[#a1a1a1] hover:text-white transition">
                ← Change Files
              </button>
            )}
            <span className="inline-flex items-center gap-1">
              <Lock className="w-3 h-3 text-amber-400" /> D365FO:LOCK
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
