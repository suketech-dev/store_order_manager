import { AlertTriangle, Bookmark, Calculator, CheckCircle2, Clock, Download, History, Keyboard, RotateCcw, ShieldCheck, Terminal, Trash2, X, XCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { modKeyLabel } from '../domain/keyboard';
import type { OrderPreset, OrderSnapshot, OrderTemplate, ParEntry } from '../types/order';
import { calcSuggestedQty } from '../utils/orderMath';
import type { PreFlightReport } from '../validators/preFlight';

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  terminalMode = false,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  terminalMode?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.isComposing) return;
      if (e.key === 'Escape' || (terminalMode && (e.key === 'n' || e.key === 'N'))) {
        e.preventDefault();
        e.stopPropagation();
        onCancel();
      } else if (e.key === 'Enter' || (terminalMode && (e.key === 'y' || e.key === 'Y'))) {
        e.preventDefault();
        e.stopPropagation();
        onConfirm();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, terminalMode, onCancel, onConfirm]);

  if (!open) return null;

  if (terminalMode) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        className="amadeus-terminal cmd-mouse-lock fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 font-mono"
        onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); }}
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
      >
        <div className="bg-[#000000] border border-[#ededed] rounded-none w-full max-w-md overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#262626] bg-[#0a0a0a] flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase text-white">{title}</h3>
            <span className="text-[12px] text-[#737373]">KB-ONLY</span>
          </div>
          <div className="p-4 text-xs text-[#d4d4d4] leading-relaxed">{message}</div>
          <div className="px-4 py-2.5 bg-[#0a0a0a] border-t border-[#262626] flex items-center justify-between gap-2 text-xs">
            <span className="px-2.5 py-1 border border-[#333333] text-[#a1a1a1]">[ESC / N] {cancelLabel}</span>
            <span className="px-2.5 py-1 border border-rose-500 bg-rose-500/20 text-rose-200 font-bold">[ENTER / Y] {confirmLabel}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/40 backdrop-blur-sm p-4"
      onClick={onCancel}
    >
      <div
        className="bg-[#ffffff] border border-[#e5e5e5] rounded-xl shadow-xl w-full max-w-md overflow-hidden view-animate"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 bg-[#e5e5e5]/40 border-b border-[#e5e5e5]">
          <h3 className="text-sm font-semibold text-[#111827]">{title}</h3>
        </div>
        <div className="p-5 text-xs sm:text-sm text-[#475569] leading-relaxed">{message}</div>
        <div className="px-5 py-3 bg-[#f7f8fa] border-t border-[#e5e5e5] flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="h-9 px-4 rounded-lg border border-[#e5e5e5] bg-[#ffffff] hover:bg-[#f4f6f8] text-[#111827] text-xs font-medium transition"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-9 px-4 rounded-lg bg-[#de5833] hover:bg-[#e37151] text-[#111827] text-xs font-semibold transition"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ShortcutsModal({
  open,
  onClose,
  commandPaletteEnabled = true,
}: {
  open: boolean;
  onClose: () => void;
  commandPaletteEnabled?: boolean;
}) {
  const prevFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (open) {
      prevFocusRef.current = document.activeElement as HTMLElement | null;
    } else if (prevFocusRef.current) {
      const el = prevFocusRef.current;
      prevFocusRef.current = null;
      requestAnimationFrame(() => {
        if (document.contains(el)) el.focus();
      });
    }
  }, [open]);

  if (!open) return null;

  const mod = modKeyLabel();
  const gridRows: [string, string][] = [
    ['Search SKU/product (Enter jumps to first cell)', '/'],
    ['Move across cells (Excel-style)', '↑ ↓ ← →'],
    ['Move down / up 1 row', 'Enter / Shift + Enter'],
    ['Step up / down by Multiple Qty', '+ / -'],
    ['Fill current cell qty across full row', `${mod} + Enter`],
    ['Clear cell to 0', 'Delete / Backspace'],
  ];

  const globalRows: [string, string][] = [
    ...(commandPaletteEnabled ? [['Toggle Cryptic Command Mode', `${mod} + K`] as [string, string]] : []),
    ['Open Pre-Flight & ZIP Export', `${mod} + E`],
    ['Previous / Next Template', '[ / ]'],
    ['Undo', `${mod} + Z`],
    ['Redo', `${mod} + Shift + Z`],
    ['Toggle Shortcuts / Close Modal', '? / Esc'],
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard shortcuts"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/40 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#ffffff] border border-[#e5e5e5] rounded-xl shadow-xl w-full max-w-lg max-h-[88vh] flex flex-col overflow-hidden view-animate"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 bg-[#e5e5e5]/40 border-b border-[#e5e5e5] flex items-center justify-between">
          <h3 className="text-base font-semibold text-[#111827] flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-[#4495d4]" /> Keyboard Shortcuts (EN/TH Layout Supported)
          </h3>
          <button type="button" onClick={onClose} aria-label="Close" className="p-1 rounded-lg hover:bg-[#f4f6f8] text-[#64748b] hover:text-[#111827]">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-4 overflow-y-auto scrollbar-thin text-sm">
          <div>
            <div className="text-xs font-semibold uppercase text-[#4495d4] mb-1.5">
              Order Grid
            </div>
            <div className="space-y-1.5">
              {gridRows.map(([label, key]) => (
                <div key={label} className="flex items-center justify-between gap-2 py-1 border-b border-[#e5e5e5] last:border-0">
                  <span className="text-xs sm:text-sm text-[#475569]">{label}</span>
                  <kbd className="px-2 py-0.5 rounded-md bg-[#f4f6f8] border border-[#e5e5e5] text-xs font-mono shrink-0">
                    {key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold uppercase text-[#4495d4] mb-1.5">
              System Shortcuts
            </div>
            <div className="space-y-1.5">
              {globalRows.map(([label, key]) => (
                <div key={label} className="flex items-center justify-between gap-2 py-1 border-b border-[#e5e5e5] last:border-0">
                  <span className="text-xs sm:text-sm text-[#475569]">{label}</span>
                  <kbd className="px-2 py-0.5 rounded-md bg-[#f4f6f8] border border-[#e5e5e5] text-xs font-mono shrink-0">
                    {key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>


        </div>
      </div>
    </div>
  );
}

export function PresetsModal({
  open,
  template,
  presets,
  onClose,
  onSavePreset,
  onLoadPreset,
  onDeletePreset,
  dark = false,
}: {
  open: boolean;
  template: OrderTemplate | null;
  presets: OrderPreset[];
  onClose: () => void;
  onSavePreset: (name: string) => void;
  onLoadPreset: (preset: OrderPreset) => void;
  onDeletePreset: (id: string) => void;
  dark?: boolean;
}) {
  const [name, setName] = useState('');
  const [sel, setSel] = useState(0);
  const list = template ? presets.filter((p) => p.templateId === template.id) : [];

  useEffect(() => {
    if (open && dark) setSel(0);
  }, [open, dark]);

  useEffect(() => {
    if (!open || !dark) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSel((i) => Math.min(Math.max(list.length - 1, 0), i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSel((i) => Math.max(0, i - 1));
      } else if (e.key === 'Delete' && !name && list[sel]) {
        e.preventDefault();
        onDeletePreset(list[sel].id);
        setSel((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, dark, list, sel, name, onClose, onDeletePreset]);

  if (!open || !template) return null;

  if (dark) {
    const active = list[sel];
    return (
      <div
        role="dialog"
        aria-modal="true"
        className="fixed top-[84px] bottom-[72px] left-0 right-14 z-40 flex flex-col bg-[#000000] text-[#f1f5f9] font-mono text-[13px] terminal-mouse-lock overflow-hidden"
      >
        <div className="px-4 py-2.5 border-b border-[#262626] flex items-center justify-between gap-4 shrink-0">
          <div className="font-bold tracking-wide text-[#f1f5f9]">
            [PR] ORDER PRESETS · {template.id}
          </div>
          <div className="text-[11px] text-[#94a3b8]">
            ENTER บันทึก/โหลด · ↑↓ เลือก · DEL ลบ · ESC กลับ
          </div>
        </div>
        <div className="px-4 py-2.5 border-b border-[#1c2128] flex items-center gap-2 shrink-0">
          <span className="text-[#94a3b8] shrink-0">SAVE &gt;</span>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (name.trim()) {
                  onSavePreset(name.trim());
                  setName('');
                  setSel(0);
                } else if (active) {
                  onLoadPreset(active);
                }
              } else if (e.key === 'Backspace' && !name && active) {
                e.preventDefault();
                onDeletePreset(active.id);
                setSel((i) => Math.max(0, i - 1));
              }
            }}
            type="text"
            placeholder="พิมพ์ชื่อ PRESET แล้ว ENTER (ปล่อยว่างแล้ว ENTER = โหลดแถวที่เลือก)"
            className="flex-1 bg-transparent border-0 text-[#f1f5f9] placeholder:text-[#475569] focus:outline-none text-[13px] font-mono"
          />
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-2 scrollbar-thin">
          <div className="grid grid-cols-[20px_1fr_180px_90px] gap-3 py-1.5 text-[11px] text-[#64748b] uppercase border-b border-[#1c2128]">
            <span></span>
            <span>NAME</span>
            <span>CREATED</span>
            <span className="text-right">ITEMS</span>
          </div>
          {list.length === 0 ? (
            <div className="py-10 text-[#475569] text-[13px]">
              -- NO SAVED PRESETS FOR {template.id} --
            </div>
          ) : (
            list.map((it, idx) => {
              const isSel = idx === sel;
              return (
                <div
                  key={it.id}
                  className={`grid grid-cols-[20px_1fr_180px_90px] gap-3 py-2 text-[13px] ${isSel ? "bg-[#1c2128] text-[#f1f5f9]" : "text-[#94a3b8]"}`}
                >
                  <span className="font-bold text-[#f1f5f9] pl-1">{isSel ? ">" : ""}</span>
                  <span className="truncate font-medium">{it.name}</span>
                  <span className="tabular-nums text-[12px] text-[#64748b]">{it.createdAt}</span>
                  <span className="text-right tabular-nums">{Object.keys(it.items).length}</span>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  }

  return (
    <div role="dialog" aria-modal="true" className={dark ? "fixed top-[84px] bottom-[72px] left-0 right-14 z-40 flex flex-col bg-[#000000]" : "fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/40 backdrop-blur-sm p-4"} onClick={onClose}>
      <div className={dark ? 'seco-modal-dark flex-1 flex flex-col w-full h-full bg-[#000000] text-[#f1f5f9] overflow-hidden' : 'bg-[#ffffff] border border-[#e5e5e5] rounded-xl shadow-xl w-full max-w-lg overflow-hidden view-animate'} onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-3.5 bg-[#e5e5e5]/40 border-b border-[#e5e5e5] flex items-center justify-between">
          <h3 className="text-base font-semibold text-[#111827] flex items-center gap-2">
            {dark && <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 border border-[#30363d] text-[#f1f5f9]">[PR]</span>}<Bookmark className="w-4 h-4 text-[#4495d4]" /> Order Presets · {template.id}
          </h3>
          <button type="button" onClick={onClose} aria-label="Close" className="p-1 rounded-lg hover:bg-[#f4f6f8] text-[#64748b] hover:text-[#111827]">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <div className="flex gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              type="text"
              placeholder="Preset name (e.g. Regular Week / Holiday)"
              className="flex-1 px-3 py-2 text-sm border border-[#e5e5e5] rounded-xl bg-[#ffffff] focus:outline-none focus:border-[#4495d4]"
            />
            <button
              type="button"
              onClick={() => {
                if (!name.trim()) return;
                onSavePreset(name.trim());
                setName('');
              }}
              className="px-4 py-2 rounded-xl bg-[#5b9e4d] hover:opacity-90 text-[#111827] font-semibold text-sm font-medium whitespace-nowrap"
            >
              Save Current Preset
            </button>
          </div>
          <div className="max-h-72 overflow-y-auto space-y-2 scrollbar-thin">
            {list.length === 0 ? (
              <div className="text-center text-sm text-[#94a3b8] py-8">No saved presets for {template.id}.</div>
            ) : (
              list.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[#e5e5e5] bg-[#f7f8fa]">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#111827] truncate">{p.name}</div>
                    <div className="text-xs text-[#64748b]">{p.createdAt} · {Object.keys(p.items).length} items</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button type="button" onClick={() => onLoadPreset(p)} className="px-3 py-1.5 rounded-lg bg-[#5b9e4d] hover:opacity-90 text-[#111827] font-semibold text-xs font-medium">
                      Load
                    </button>
                    <button type="button" onClick={() => onDeletePreset(p.id)} aria-label="Delete preset" className="p-1.5 rounded-lg border border-[#de5833] text-[#111827] hover:bg-[#de5833]/15">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ParModal({
  open,
  template,
  parMap,
  onClose,
  onUpdatePar,
  onApplyPar,
  dark = false,
}: {
  open: boolean;
  template: OrderTemplate | null;
  parMap: Record<string, ParEntry>;
  onClose: () => void;
  onUpdatePar: (code: string, patch: Partial<ParEntry>) => void;
  onApplyPar: (dayIdx: number) => void;
  dark?: boolean;
}) {
  const [search, setSearch] = useState('');
  const [dayIdx, setDayIdx] = useState(0);
  const [showAll, setShowAll] = useState(false);
  if (!open || !template) return null;


  const q = search.trim().toLowerCase();
  const matched = template.items.filter((it) => !q || `${it.c} ${it.d}`.toLowerCase().includes(q));
  const rows = showAll || q ? matched : matched.slice(0, 80);
  const hasMore = !showAll && !q && matched.length > rows.length;

  return (
    <div role="dialog" aria-modal="true" className={dark ? "fixed top-[84px] bottom-[72px] left-0 right-14 z-40 flex flex-col bg-[#000000]" : "fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/40 backdrop-blur-sm p-4"} onClick={onClose}>
      <div className={dark ? 'seco-modal-dark flex-1 flex flex-col w-full h-full bg-[#000000] text-[#f1f5f9] overflow-hidden' : 'bg-[#ffffff] border border-[#e5e5e5] rounded-xl shadow-xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden view-animate'} onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-3.5 bg-[#e5e5e5]/40 border-b border-[#e5e5e5] flex items-center justify-between">
          <h3 className="text-base font-semibold text-[#111827] flex items-center gap-2">
            {dark && <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 border border-[#30363d] text-[#f1f5f9]">[PA]</span>}<Calculator className="w-4 h-4 text-[#4495d4]" /> Par Level Calculator · {template.id}
          </h3>
          <button type="button" onClick={onClose} aria-label="Close" className="p-1 rounded-lg hover:bg-[#f4f6f8] text-[#64748b] hover:text-[#111827]">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-5 py-3 border-b border-[#e5e5e5] flex flex-wrap items-center gap-2">
          <input value={search} onChange={(e) => setSearch(e.target.value)} type="text" placeholder="Search SKU or product..." className="flex-1 min-w-[180px] px-3 py-1.5 text-sm border border-[#e5e5e5] rounded-xl bg-[#ffffff] focus:outline-none focus:border-[#4495d4]" />
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[#64748b]">Target day:</span>
            <select value={dayIdx} onChange={(e) => setDayIdx(Number(e.target.value))} className="px-2.5 py-1.5 border border-[#e5e5e5] rounded-lg bg-[#ffffff] focus:outline-none focus:border-[#4495d4]">
              {template.days.map((d, i) => (
                <option key={i} value={i}>{d.date || `Day ${i + 1}`}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex-1 overflow-auto scrollbar-thin">
          <table className="w-full text-xs sm:text-sm">
            <thead className="sticky top-0 bg-[#f7f8fa] border-b border-[#e5e5e5]">
              <tr>
                <th className="px-4 py-2 text-left">SKU / Description</th>
                <th className="px-2 py-2 text-right">Mult</th>
                <th className="px-2 py-2 text-right">Par</th>
                <th className="px-2 py-2 text-right">On Hand</th>
                <th className="px-4 py-2 text-right">Suggested</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5e5e5]">
              {rows.map((it) => {
                const entry = parMap[it.c] || { par: 0, onHand: 0 };
                const sug = calcSuggestedQty(entry.par, entry.onHand, it.m);
                return (
                  <tr key={it.c}>
                    <td className="px-4 py-2">
                      <div className="font-mono text-[12px] text-[#64748b]">{it.c}</div>
                      <div className="text-xs font-medium text-[#111827] truncate max-w-[260px]">{it.d}</div>
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums text-[#64748b]">{it.m}</td>
                    <td className="px-2 py-2 text-right">
                      <input type="number" min={0} value={entry.par || ''} onChange={(e) => onUpdatePar(it.c, { par: Math.max(0, Number(e.target.value) || 0) })} className="qty-input" />
                    </td>
                    <td className="px-2 py-2 text-right">
                      <input type="number" min={0} value={entry.onHand || ''} onChange={(e) => onUpdatePar(it.c, { onHand: Math.max(0, Number(e.target.value) || 0) })} className="qty-input" />
                    </td>
                    <td className={`px-4 py-2 text-right tabular-nums font-bold ${sug > 0 ? 'text-[#4495d4]' : 'text-[#94a3b8]'}`}>
                      {sug.toLocaleString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="px-5 py-3 bg-[#f7f8fa] border-t border-[#e5e5e5] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-[#64748b] tabular-nums">
            <span>Showing {rows.length} / {matched.length} items</span>
            {hasMore && (
              <button
                type="button"
                onClick={() => setShowAll(true)}
                className="px-2.5 py-1 rounded-lg border border-[#5b9e4d] bg-[#5b9e4d]/15 text-[#111827] font-medium hover:bg-[#5b9e4d]/20"
              >
                Show All ({matched.length})
              </button>
            )}
            {showAll && matched.length > 80 && !q && (
              <button
                type="button"
                onClick={() => setShowAll(false)}
                className="px-2.5 py-1 rounded-lg border border-[#e5e5e5] text-[#475569] font-medium"
              >
                Collapse to 80
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-[#e5e5e5] text-sm font-medium">Cancel</button>
            <button type="button" onClick={() => onApplyPar(dayIdx)} className="px-4 py-2 rounded-xl bg-[#5b9e4d] hover:opacity-90 text-[#111827] font-semibold text-sm font-medium">
              Apply Suggestions
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function HistoryModal({
  open,
  snapshots,
  onClose,
  onSaveSnapshot,
  onRestoreSnapshot,
  onDeleteSnapshot,
  dark = false,
}: {
  open: boolean;
  snapshots: OrderSnapshot[];
  onClose: () => void;
  onSaveSnapshot: (label: string) => void;
  onRestoreSnapshot: (snap: OrderSnapshot) => void;
  onDeleteSnapshot: (id: string) => void;
  dark?: boolean;
}) {
  const [label, setLabel] = useState('');
  const [sel, setSel] = useState(0);

  useEffect(() => {
    if (open && dark) setSel(0);
  }, [open, dark]);

  useEffect(() => {
    if (!open || !dark) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSel((i) => Math.min(Math.max(snapshots.length - 1, 0), i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSel((i) => Math.max(0, i - 1));
      } else if (e.key === 'Delete' && !label && snapshots[sel]) {
        e.preventDefault();
        onDeleteSnapshot(snapshots[sel].id);
        setSel((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, dark, snapshots, sel, label, onClose, onDeleteSnapshot]);

  if (!open) return null;

  if (dark) {
    const active = snapshots[sel];
    return (
      <div
        role="dialog"
        aria-modal="true"
        className="fixed top-[84px] bottom-[72px] left-0 right-14 z-40 flex flex-col bg-[#000000] text-[#f1f5f9] font-mono text-[13px] terminal-mouse-lock overflow-hidden"
      >
        <div className="px-4 py-2.5 border-b border-[#262626] flex items-center justify-between gap-4 shrink-0">
          <div className="font-bold tracking-wide text-[#f1f5f9]">
            [HI] DRAFT SNAPSHOTS (MAX 5)
          </div>
          <div className="text-[11px] text-[#94a3b8]">
            ENTER บันทึก/กู้คืน · ↑↓ เลือก · DEL ลบ · ESC กลับ
          </div>
        </div>
        <div className="px-4 py-2.5 border-b border-[#1c2128] flex items-center gap-2 shrink-0">
          <span className="text-[#94a3b8] shrink-0">SAVE &gt;</span>
          <input
            autoFocus
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (label.trim()) {
                  onSaveSnapshot(label.trim());
                  setLabel('');
                  setSel(0);
                } else if (active) {
                  onRestoreSnapshot(active);
                } else {
                  onSaveSnapshot(`Saved ${new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`);
                  setSel(0);
                }
              } else if (e.key === 'Backspace' && !label && active) {
                e.preventDefault();
                onDeleteSnapshot(active.id);
                setSel((i) => Math.max(0, i - 1));
              }
            }}
            type="text"
            placeholder="พิมพ์ชื่อ SNAPSHOT แล้ว ENTER (ปล่อยว่างแล้ว ENTER = กู้คืนแถวที่เลือก)"
            className="flex-1 bg-transparent border-0 text-[#f1f5f9] placeholder:text-[#475569] focus:outline-none text-[13px] font-mono"
          />
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-2 scrollbar-thin">
          <div className="grid grid-cols-[20px_1fr_170px_140px] gap-3 py-1.5 text-[11px] text-[#64748b] uppercase border-b border-[#1c2128]">
            <span></span>
            <span>LABEL</span>
            <span>CREATED</span>
            <span className="text-right">SKUS / UNITS</span>
          </div>
          {snapshots.length === 0 ? (
            <div className="py-10 text-[#475569] text-[13px]">
              -- NO SAVED SNAPSHOTS --
            </div>
          ) : (
            snapshots.map((snap, idx) => {
              const isSel = idx === sel;
              return (
                <div
                  key={snap.id}
                  className={`grid grid-cols-[20px_1fr_170px_140px] gap-3 py-2 text-[13px] ${isSel ? "bg-[#1c2128] text-[#f1f5f9]" : "text-[#94a3b8]"}`}
                >
                  <span className="font-bold text-[#f1f5f9] pl-1">{isSel ? ">" : ""}</span>
                  <span className="truncate font-medium">{snap.label}</span>
                  <span className="tabular-nums text-[12px] text-[#64748b]">{snap.createdAt}</span>
                  <span className="text-right tabular-nums">{snap.orderedSkus} / {snap.totalUnits.toLocaleString()}</span>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  }

  return (
    <div role="dialog" aria-modal="true" className={dark ? "fixed top-[84px] bottom-[72px] left-0 right-14 z-40 flex flex-col bg-[#000000]" : "fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/40 backdrop-blur-sm p-4"} onClick={onClose}>
      <div className={dark ? 'seco-modal-dark flex-1 flex flex-col w-full h-full bg-[#000000] text-[#f1f5f9] overflow-hidden' : 'bg-[#ffffff] border border-[#e5e5e5] rounded-xl shadow-xl w-full max-w-lg overflow-hidden view-animate'} onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-3.5 bg-[#e5e5e5]/40 border-b border-[#e5e5e5] flex items-center justify-between">
          <h3 className="text-base font-semibold text-[#111827] flex items-center gap-2">
            {dark && <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 border border-[#30363d] text-[#f1f5f9]">[HI]</span>}<History className="w-4 h-4 text-[#4495d4]" /> Draft Snapshots (up to 5)
          </h3>
          <button type="button" onClick={onClose} aria-label="Close" className="p-1 rounded-lg hover:bg-[#f4f6f8] text-[#64748b] hover:text-[#111827]">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <div className="flex gap-2">
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              type="text"
              placeholder="Snapshot label (e.g. Before rounding)"
              className="flex-1 px-3 py-2 text-sm border border-[#e5e5e5] rounded-xl bg-[#ffffff] focus:outline-none focus:border-[#4495d4]"
            />
            <button
              type="button"
              onClick={() => {
                onSaveSnapshot(label.trim() || `Saved ${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`);
                setLabel('');
              }}
              className="px-4 py-2 rounded-xl bg-[#5b9e4d] hover:opacity-90 text-[#111827] font-semibold text-sm font-medium whitespace-nowrap"
            >
              Save Snapshot
            </button>
          </div>
          <div className="max-h-72 overflow-y-auto space-y-2 scrollbar-thin">
            {snapshots.length === 0 ? (
              <div className="text-center text-sm text-[#94a3b8] py-8">No saved snapshots yet.</div>
            ) : (
              snapshots.map((snap) => (
                <div key={snap.id} className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[#e5e5e5] bg-[#f7f8fa]">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#111827] truncate">{snap.label}</div>
                    <div className="text-[12px] text-[#64748b] flex items-center gap-1.5 mt-0.5 tabular-nums">
                      <Clock className="w-3 h-3" /> {snap.createdAt} · {snap.orderedSkus} SKUs ({snap.totalUnits.toLocaleString()} units)
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onRestoreSnapshot(snap)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#5b9e4d] hover:opacity-90 text-[#111827] font-semibold text-xs font-medium inline-flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" /> Restore
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSnapshot(snap.id)}
                      aria-label="Delete snapshot"
                      className="p-1.5 rounded-lg border border-[#de5833] text-[#111827] hover:bg-[#de5833]/15"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ExportSummaryModal({
  open,
  title,
  confirmLabel = 'Confirm Export',
  report,
  terminalMode = false,
  onClose,
  onConfirmExport,
}: {
  open: boolean;
  title: string;
  confirmLabel?: string;
  report: PreFlightReport;
  terminalMode?: boolean;
  onClose: () => void;
  onConfirmExport: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.isComposing) return;
      if (e.key === 'Escape' || (terminalMode && (e.key === 'n' || e.key === 'N'))) {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      } else if (
        (e.key === 'Enter' || (terminalMode && (e.key === 'y' || e.key === 'Y'))) &&
        report.canExport
      ) {
        e.preventDefault();
        e.stopPropagation();
        onConfirmExport();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, terminalMode, report.canExport, onClose, onConfirmExport]);

  if (!open) return null;

  const badgeStyles =
    report.overallStatus === 'pass'
      ? 'bg-[#5b9e4d]/10 text-[#5b9e4d] border-[#5b9e4d]/40'
      : report.overallStatus === 'warn'
        ? 'bg-[#e37151]/10 text-[#e37151] border-[#e37151]/40'
        : 'bg-[#de5833]/10 text-[#de5833] border-[#de5833]/40';

  const badgeText =
    report.overallStatus === 'pass'
      ? 'Ready for D365FO Import'
      : report.overallStatus === 'warn'
        ? 'Review Warnings'
        : 'Errors Found';

  if (terminalMode) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        className="amadeus-terminal cmd-mouse-lock fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 font-mono"
        onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); }}
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
      >
        <div className="bg-[#000000] border border-[#ededed] rounded-none w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden">
          <div className="px-4 py-2.5 bg-[#0a0a0a] border-b border-[#262626] flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase text-white truncate">{title}</span>
            <span className={`px-2 py-0.5 border text-[12px] font-bold uppercase rounded-none ${
              report.overallStatus === 'pass'
                ? 'border-emerald-500 text-emerald-300 bg-emerald-500/10'
                : report.overallStatus === 'warn'
                  ? 'border-amber-500 text-amber-300 bg-amber-500/10'
                  : 'border-rose-500 text-rose-300 bg-rose-500/10'
            }`}>
              {badgeText}
            </span>
          </div>

          <div className="grid grid-cols-3 divide-x divide-[#262626] border-b border-[#262626] text-center bg-[#050505]">
            <div className="py-2.5">
              <div className="text-[12px] text-[#737373] uppercase">Templates</div>
              <div className="text-base font-bold text-white tabular-nums">{report.templateCount}</div>
            </div>
            <div className="py-2.5">
              <div className="text-[12px] text-[#737373] uppercase">Ordered SKUs</div>
              <div className="text-base font-bold text-white tabular-nums">{report.orderedSkus}</div>
            </div>
            <div className="py-2.5">
              <div className="text-[12px] text-emerald-400 uppercase">Total Units</div>
              <div className="text-base font-bold text-emerald-300 tabular-nums">{report.totalUnits.toLocaleString()}</div>
            </div>
          </div>

          <div className="divide-y divide-[#1a1a1a] overflow-y-auto scrollbar-none">
            {report.checks.map((chk) => (
              <div key={chk.id} className="px-4 py-2 flex items-start justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="text-white font-semibold">{chk.label}</div>
                  <div className="text-[12px] text-[#8a8a8a]">{chk.detail}</div>
                </div>
                <span className={`shrink-0 text-[12px] font-bold uppercase px-1.5 py-0.5 border rounded-none ${
                  chk.status === 'pass'
                    ? 'border-emerald-500/50 text-emerald-400'
                    : chk.status === 'warn'
                      ? 'border-amber-500/50 text-amber-300'
                      : 'border-rose-500/50 text-rose-300'
                }`}>
                  {chk.status}
                </span>
              </div>
            ))}
          </div>

          {report.issues.length > 0 && (
            <div className="px-4 py-2.5 border-t border-amber-500/40 bg-amber-950/20 text-[12px] text-amber-200 space-y-1 max-h-28 overflow-y-auto scrollbar-none">
              <div className="font-bold uppercase">Issues ({report.issues.length})</div>
              {report.issues.map((iss, idx) => (
                <div key={`${iss.templateId}-${iss.skuCode || 'tpl'}-${idx}`}>
                  [{iss.templateId}{iss.skuCode ? ` · ${iss.skuCode}` : ''}] {iss.message}
                </div>
              ))}
            </div>
          )}

          <div className="px-4 py-2.5 bg-[#0a0a0a] border-t border-[#262626] flex items-center justify-between gap-2 text-xs">
            <span className="px-2.5 py-1 border border-[#333333] text-[#a1a1a1]">[ESC / N] Cancel</span>
            <span className={`px-2.5 py-1 border font-bold ${
              report.canExport
                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                : 'border-rose-500/60 bg-rose-500/10 text-rose-300'
            }`}>
              {report.canExport ? `[ENTER / Y] ${confirmLabel}` : `BLOCKED: ${report.failCount} ERROR(S)`}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/40 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-[#ffffff] border border-[#e5e5e5] rounded-xl shadow-xl w-full max-w-lg max-h-[88vh] flex flex-col overflow-hidden view-animate" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-4 border-b border-[#e5e5e5] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-[#111827] truncate">{title}</h3>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="p-1 rounded-lg hover:bg-[#f4f6f8] text-[#64748b] hover:text-[#111827] shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-4 overflow-y-auto scrollbar-thin">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-[#f7f8fa] border border-[#e5e5e5] p-2.5">
              <div className="text-[12px] text-[#64748b]">Templates</div>
              <div className="text-lg font-bold tabular-nums">{report.templateCount}</div>
            </div>
            <div className="rounded-xl bg-[#f7f8fa] border border-[#e5e5e5] p-2.5">
              <div className="text-[12px] text-[#64748b]">Ordered SKUs</div>
              <div className="text-lg font-bold tabular-nums">{report.orderedSkus}</div>
            </div>
            <div className="rounded-xl bg-[#5b9e4d]/10 border border-[#5b9e4d]/30 p-2.5">
              <div className="text-[12px] text-[#5b9e4d]">Total Units</div>
              <div className="text-lg font-bold text-[#5b9e4d] tabular-nums">{report.totalUnits.toLocaleString()}</div>
            </div>
          </div>

          <div className="rounded-xl border border-[#e5e5e5] overflow-hidden">
            <div className="px-3.5 py-2.5 bg-[#f7f8fa] border-b border-[#e5e5e5] flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#111827] inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#4495d4]" /> Excel Pre-Flight Validator
              </span>
              <span className={`px-2 py-0.5 rounded-full border text-[12px] font-semibold ${badgeStyles}`}>
                {badgeText}
              </span>
            </div>
            <div className="divide-y divide-[#e5e5e5]">
              {report.checks.map((chk) => (
                <div key={chk.id} className="px-3.5 py-2.5 flex items-start gap-2.5 text-xs">
                  {chk.status === 'pass' ? (
                    <CheckCircle2 className="w-4 h-4 text-[#5b9e4d] shrink-0 mt-0.5" />
                  ) : chk.status === 'warn' ? (
                    <AlertTriangle className="w-4 h-4 text-[#e37151] shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-[#de5833] shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-[#111827]">{chk.label}</div>
                    <div className="text-[#64748b] mt-0.5">{chk.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {report.issues.length > 0 && (
            <div className="rounded-xl border border-[#e37151]/30 bg-[#e37151]/5 p-3 space-y-1.5">
              <div className="text-[12px] font-semibold text-[#e37151]">
                Details ({report.issues.length} items)
              </div>
              <ul className="space-y-1 text-[12px] text-[#475569]">
                {report.issues.map((iss, idx) => (
                  <li key={`${iss.templateId}-${iss.skuCode || 'tpl'}-${idx}`} className="flex items-start gap-1.5">
                    <span className={`font-mono font-semibold shrink-0 ${iss.severity === 'fail' ? 'text-[#de5833]' : 'text-[#e37151]'}`}>
                      [{iss.templateId}{iss.skuCode ? ` · ${iss.skuCode}` : ''}]
                    </span>
                    <span>{iss.message}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="px-5 py-3 bg-[#f7f8fa] border-t border-[#e5e5e5] flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-[#e5e5e5] text-sm font-medium">Cancel</button>
          <button
            type="button"
            disabled={!report.canExport}
            onClick={onConfirmExport}
            className={`px-4 py-2 rounded-xl text-white text-sm font-medium inline-flex items-center gap-1.5 transition ${
              !report.canExport
                ? 'bg-[#e5e5e5] text-[#64748b] cursor-not-allowed'
                : 'bg-[#5b9e4d] hover:bg-[#4e8a41]'
            }`}
          >
            <Download className="w-4 h-4" />{' '}
            {!report.canExport
              ? `Fix errors before export (${report.failCount} found)`
              : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
