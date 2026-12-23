import {
  Bookmark,
  Calculator,
  ChevronDown,
  Copy,
  Eraser,
  History,
  LayoutGrid,
  Layers,
  Lock,
  Minus,
  Maximize2,
  Minimize2,
  Plus,
  Redo2,
  Search,
  SlidersHorizontal,
  Table2,
  Terminal,
  Undo2,
  Wand2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { QuantityPatch } from '../application/setQuantities';
import type { CommandFilterPayload, CommandPreviewTarget } from './CommandDialog';
import { getThaiWeekdayShort } from '../domain/dateLabel';
import { codeToDigit, isStepDownEvent, isStepUpEvent, modKeyLabel } from '../domain/keyboard';
import type { OrderItem, OrderTemplate } from '../types/order';
import { itemHasInvalidMult, itemTotal, sortTemplates } from '../utils/orderMath';

interface MatrixViewProps {
  templates: OrderTemplate[];
  activeTemplate: OrderTemplate;
  onSelectTemplate: (id: string) => void;
  compactMode: boolean;
  onToggleCompact: () => void;
  showGroup: boolean;
  showNote: boolean;
  onToggleGroup: () => void;
  onToggleNote: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onAutoRound: () => void;
  onClearTemplate: () => void;
  onOpenPresets: () => void;
  onOpenPar: () => void;
  onOpenHistory: () => void;
  onSetQuantities: (patches: QuantityPatch[], opts?: { recordHistory?: boolean; toastMessage?: string }) => void;
  onCopyPrevDay: (tplId: string, dayIdx: number) => void;
  onFillRowWeek: (tplId: string, skuCode: string) => void;
  onClearRow: (tplId: string, skuCode: string) => void;
  commandPaletteEnabled: boolean;
  commandOpen: boolean;
  onOpenCommandPalette: () => void;
  searchInputRef: React.RefObject<HTMLInputElement>;
  cmdPreview?: CommandPreviewTarget | null;
  cmdFlashCells?: string[];
  externalFilter?: (CommandFilterPayload & { seq: number }) | null;
  externalJumpSku?: { sku: string; seq: number } | null;
  externalPageNav?: { direction: 'next' | 'prev'; seq: number } | null;
}

export function MatrixView({
  templates,
  activeTemplate,
  onSelectTemplate,
  compactMode,
  onToggleCompact,
  showGroup,
  showNote,
  onToggleGroup,
  onToggleNote,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onAutoRound,
  onClearTemplate,
  onOpenPresets,
  onOpenPar,
  onOpenHistory,
  onSetQuantities,
  onCopyPrevDay,
  onFillRowWeek,
  onClearRow,
  commandPaletteEnabled,
  commandOpen,
  onOpenCommandPalette,
  searchInputRef,
  cmdPreview = null,
  cmdFlashCells = [],
  externalFilter = null,
  externalJumpSku = null,
  externalPageNav = null,
}: MatrixViewProps) {
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('');
  const [onlyOrdered, setOnlyOrdered] = useState(false);
  const [onlyInvalid, setOnlyInvalid] = useState(false);
  const [globalSearch, setGlobalSearch] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(100);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'cards' : 'table',
  );
  const [cardDayIdx, setCardDayIdx] = useState(0);
  const [activeCell, setActiveCell] = useState<{ row: number; col: number }>({ row: 0, col: 0 });
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const cellUndoRecordedRef = useRef<string | null>(null);
  const toolsMenuRef = useRef<HTMLDivElement>(null);

  // Auto-Focus Mode: collapse heavy top chrome & quick-action column when Command Mode is open
  const isFocusMode = commandOpen;
  const effShowGroup = isFocusMode ? false : showGroup;
  const effShowNote = isFocusMode ? true : showNote;

  useEffect(() => {
    if (!toolsMenuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (toolsMenuRef.current && !toolsMenuRef.current.contains(e.target as Node)) {
        setToolsMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setToolsMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [toolsMenuOpen]);

  const modLabel = useMemo(() => modKeyLabel(), []);
  const sortedTemplates = useMemo(() => sortTemplates(templates), [templates]);

  const groups = useMemo(
    () => [...new Set(activeTemplate.items.map((it) => it.g).filter(Boolean))].sort(),
    [activeTemplate],
  );

  const isGlobal = globalSearch && search.trim().length > 0;
  const maxDays = isGlobal ? Math.max(...templates.map((t) => t.days.length)) : activeTemplate.days.length;
  const headerTpl = isGlobal
    ? templates.find((t) => t.days.length === maxDays) || activeTemplate
    : activeTemplate;

  const invalidCount = useMemo(() => {
    if (isGlobal) {
      return templates.reduce((s, t) => s + t.items.filter(itemHasInvalidMult).length, 0);
    }
    return activeTemplate.items.filter(itemHasInvalidMult).length;
  }, [templates, activeTemplate, isGlobal]);

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list: { tpl: OrderTemplate; it: OrderItem }[] = [];
    const source = isGlobal ? templates : [activeTemplate];
    source.forEach((tpl) => {
      tpl.items.forEach((it) => {
        if (groupFilter && it.g !== groupFilter) return;
        if (onlyOrdered && itemTotal(it) <= 0) return;
        if (onlyInvalid && !itemHasInvalidMult(it)) return;
        if (q) {
          const hay = `${tpl.id} ${it.c} ${it.d} ${it.g} ${it.p} ${it.n}`.toLowerCase();
          if (!hay.includes(q)) return;
        }
        list.push({ tpl, it });
      });
    });
    return list;
  }, [templates, activeTemplate, isGlobal, search, groupFilter, onlyOrdered, onlyInvalid]);

  const totalPages = Math.max(1, Math.ceil(filteredEntries.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const slice = filteredEntries.slice((safePage - 1) * pageSize, safePage * pageSize);

  useEffect(() => {
    setActiveCell({ row: 0, col: 0 });
    cellUndoRecordedRef.current = null;
  }, [activeTemplate.id, safePage]);

  // Apply filter commands triggered from Amadeus Pro Command Bar (/, f m, f o, f all)
  useEffect(() => {
    if (!externalFilter) return;
    if (externalFilter.reset) {
      setSearch('');
      setGroupFilter('');
      setOnlyOrdered(false);
      setOnlyInvalid(false);
    } else {
      if (externalFilter.search !== undefined) setSearch(externalFilter.search);
      if (externalFilter.onlyOrdered !== undefined) setOnlyOrdered(externalFilter.onlyOrdered);
      if (externalFilter.onlyInvalid !== undefined) setOnlyInvalid(externalFilter.onlyInvalid);
    }
    setPage(1);
  }, [externalFilter]);

  // Keyboard page navigation from Order Terminal (pn / pp)
  useEffect(() => {
    if (!externalPageNav) return;
    setPage((p) => {
      if (externalPageNav.direction === 'next') return Math.min(totalPages, p + 1);
      return Math.max(1, p - 1);
    });
  }, [externalPageNav, totalPages]);

  // Table Live Sync & g <line> jump: auto-jump pagination & smooth-scroll to targeted SKU
  useEffect(() => {
    const targetSku = cmdPreview?.primarySku || externalJumpSku?.sku;
    if (!targetSku) return;
    const matchIdx = filteredEntries.findIndex(
      (entry) => entry.tpl.id === activeTemplate.id && entry.it.c === targetSku,
    );
    if (matchIdx === -1) return;
    const targetPage = Math.floor(matchIdx / pageSize) + 1;
    if (targetPage !== safePage) {
      setPage(targetPage);
    }
    requestAnimationFrame(() => {
      const rowEl = document.querySelector<HTMLElement>(`tr[data-sku="${CSS.escape(targetSku)}"]`);
      rowEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }, [cmdPreview?.primarySku, externalJumpSku, filteredEntries, activeTemplate.id, pageSize, safePage]);

  const cmdPreviewSkuSet = useMemo(() => new Set(cmdPreview?.skuCodes ?? []), [cmdPreview]);
  const cmdPreviewDaySet = useMemo(() => new Set(cmdPreview?.dayIndices ?? []), [cmdPreview]);
  const cmdFlashSet = useMemo(() => new Set(cmdFlashCells), [cmdFlashCells]);

  const orderedSkus = activeTemplate.items.filter((it) => itemTotal(it) > 0).length;
  const totalUnits = activeTemplate.items.reduce((s, it) => s + itemTotal(it), 0);

  const footerTotals = useMemo(() => {
    const byDay = Array(headerTpl.days.length).fill(0) as number[];
    let grand = 0;
    filteredEntries.forEach(({ it }) => {
      it.q.forEach((v, idx) => {
        if (idx < byDay.length) byDay[idx] += Number(v) || 0;
      });
      grand += itemTotal(it);
    });
    return { byDay, grand };
  }, [filteredEntries, headerTpl.days.length]);

  const sanitizeDigits = (raw: string): number => {
    const digits = raw.replace(/\D/g, '');
    return digits ? parseInt(digits, 10) : 0;
  };

  const commitSingleCellEdit = (tplId: string, skuCode: string, dayIdx: number, qty: number, cellKey: string) => {
    const needHistory = cellUndoRecordedRef.current !== cellKey;
    if (needHistory) cellUndoRecordedRef.current = cellKey;
    onSetQuantities([{ tplId, skuCode, dayIdx, qty }], { recordHistory: needHistory });
  };

  const allowDigitsOnlyKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const navKeys = ['Backspace', 'Delete', 'Tab', 'Escape', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'];
    if (navKeys.includes(e.key)) return;
    if (!/^[0-9]$/.test(e.key)) {
      e.preventDefault();
    }
  };

  const focusCell = (r: number, c: number) => {
    const target = document.querySelector<HTMLInputElement>(`input[data-cell="${r}-${c}"]`);
    if (target) {
      target.focus();
      target.select();
      setActiveCell({ row: r, col: c });
    }
  };

  const handleCellKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    rowIdx: number,
    colIdx: number,
    tpl: OrderTemplate,
    it: OrderItem,
    currentVal: number,
  ) => {
    if (e.nativeEvent.isComposing) return;

    const cellKey = `${tpl.id}-${it.c}-${colIdx}`;
    const step = Math.max(1, Number(it.m) || 1);

    // Cmd/Ctrl + Enter: fill current cell value across all days in this row
    if ((e.metaKey || e.ctrlKey) && (e.key === 'Enter' || e.code === 'Enter' || e.code === 'NumpadEnter')) {
      e.preventDefault();
      const patches: QuantityPatch[] = tpl.days.map((_, dIdx) => ({
        tplId: tpl.id,
        skuCode: it.c,
        dayIdx: dIdx,
        qty: currentVal,
      }));
      onSetQuantities(patches, {
        recordHistory: true,
        toastMessage: `เติมยอด ${currentVal.toLocaleString()} ทุกวันให้ ${it.c} แล้ว`,
      });
      return;
    }

    // Navigation: Enter / Shift+Enter / Arrow keys
    if (e.key === 'Enter' || e.code === 'Enter' || e.code === 'NumpadEnter') {
      e.preventDefault();
      focusCell(e.shiftKey ? rowIdx - 1 : rowIdx + 1, colIdx);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      focusCell(rowIdx + 1, colIdx);
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      focusCell(rowIdx - 1, colIdx);
      return;
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      focusCell(rowIdx, colIdx + 1);
      return;
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      focusCell(rowIdx, colIdx - 1);
      return;
    }

    if (e.ctrlKey || e.metaKey || e.altKey) return;

    // Step +/- by Multiple Qty
    if (isStepUpEvent(e)) {
      e.preventDefault();
      onSetQuantities([{ tplId: tpl.id, skuCode: it.c, dayIdx: colIdx, qty: currentVal + step }], {
        recordHistory: true,
      });
      return;
    }
    if (isStepDownEvent(e)) {
      e.preventDefault();
      onSetQuantities([{ tplId: tpl.id, skuCode: it.c, dayIdx: colIdx, qty: Math.max(0, currentVal - step) }], {
        recordHistory: true,
      });
      return;
    }

    // Delete: clear cell immediately
    if (e.key === 'Delete') {
      e.preventDefault();
      if (currentVal !== 0) {
        onSetQuantities([{ tplId: tpl.id, skuCode: it.c, dayIdx: colIdx, qty: 0 }], {
          recordHistory: true,
        });
      }
      return;
    }

    // Backspace: if full selection, clear to 0 cleanly
    if (e.key === 'Backspace') {
      const el = e.currentTarget;
      const isAllSelected = el.value.length > 0 && el.selectionStart === 0 && el.selectionEnd === el.value.length;
      if (isAllSelected && currentVal !== 0) {
        e.preventDefault();
        onSetQuantities([{ tplId: tpl.id, skuCode: it.c, dayIdx: colIdx, qty: 0 }], {
          recordHistory: true,
        });
      }
      return;
    }

    // Thai-layout top-row digits (Digit0-9 / Numpad0-9) via KeyboardEvent.code
    const mappedDigit = codeToDigit(e.code);
    if (mappedDigit !== null && !/^[0-9]$/.test(e.key)) {
      e.preventDefault();
      const el = e.currentTarget;
      const valStr = el.value;
      const start = el.selectionStart ?? valStr.length;
      const end = el.selectionEnd ?? valStr.length;
      const nextRaw = valStr.slice(0, start) + mappedDigit + valStr.slice(end);
      commitSingleCellEdit(tpl.id, it.c, colIdx, sanitizeDigits(nextRaw), cellKey);
      return;
    }

    allowDigitsOnlyKeyDown(e);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-1.5 view-animate">
      {isFocusMode ? (
        /* Pure Monochrome Amadeus Order Terminal Status Bar (100% Keyboard-Only) */
        <div className="terminal-mouse-lock bg-[#0a0a0a] border border-[#262626] rounded-lg px-2.5 py-1.5 shrink-0 flex flex-wrap items-center justify-between gap-2 font-mono">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 bg-white text-black rounded-md shrink-0 tracking-wider uppercase">
              <Terminal className="w-3 h-3" /> ORDER TERMINAL
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 border border-[#333333] bg-[#111111] text-[#ededed] rounded-md shrink-0">
              <Lock className="w-2.5 h-2.5" /> D365FO:LOCK
            </span>
            <div className="flex flex-wrap items-center gap-1">
              {sortedTemplates.map((t) => {
                const active = t.id === activeTemplate.id;
                const units = t.items.reduce((s, it) => s + itemTotal(it), 0);
                return (
                  <span
                    key={t.id}
                    className={`px-2 py-0.5 border text-[11px] inline-flex items-center gap-1 ${
                      active
                        ? 'bg-white text-black border-white font-semibold rounded-md'
                        : 'bg-[#111111] text-[#a1a1a1] border-[#262626] rounded-md'
                    }`}
                  >
                    <span>{t.id}</span>
                    {units > 0 && (
                      <span className={`text-[10px] px-1 tabular-nums font-bold ${active ? 'bg-black text-white' : 'bg-zinc-800 text-zinc-100'}`}>
                        {units.toLocaleString()}
                      </span>
                    )}
                  </span>
                );
              })}
            </div>

            {(search.trim() || onlyOrdered || onlyInvalid || groupFilter) && (
              <div className="flex flex-wrap items-center gap-1 pl-1.5 border-l border-[#262626] text-[10px]">
                {search.trim() && (
                  <span className="px-1.5 py-0.5 bg-white text-black font-bold">/{search.trim()}</span>
                )}
                {onlyOrdered && (
                  <span className="px-1.5 py-0.5 bg-white text-black font-bold">FILTER:ORDERED</span>
                )}
                {onlyInvalid && (
                  <span className="px-1.5 py-0.5 border border-dashed border-white text-white font-bold">
                    MULT-ERR:{invalidCount}
                  </span>
                )}
                {groupFilter && (
                  <span className="px-1.5 py-0.5 border border-zinc-500 text-zinc-200">{groupFilter}</span>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0 text-[11px]">
            <span className="text-zinc-300 tabular-nums">
              ORD <strong className="text-white">{orderedSkus}/{activeTemplate.items.length}</strong> ({totalUnits.toLocaleString()})
            </span>
            {totalPages > 1 && (
              <span className="px-1.5 py-0.5 border border-[#333333] bg-[#111111] text-[#ededed] rounded-md text-[10px] tabular-nums">
                P{safePage}/{totalPages}
              </span>
            )}
            <span className="px-1.5 py-0.5 border border-[#333333] bg-[#111111] text-white rounded-md text-[10px] font-semibold tracking-wider">
              KB-100%
            </span>
          </div>
        </div>
      ) : (
        <>
          {!compactMode && (
            <div className="bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 shadow-soft shrink-0">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5" /> เลือก Template (ExportSO)
                  <span className="ml-1 inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 normal-case tracking-normal">
                    <Lock className="w-2.5 h-2.5" /> D365FO Lock · แก้ได้เฉพาะ Qty
                  </span>
                </div>
                <div className="text-xs text-zinc-500 dark:text-slate-400 tabular-nums">
                  ไฟล์: {activeTemplate.file} · {activeTemplate.days.length} วัน · สั่งแล้ว {orderedSkus}/{activeTemplate.items.length} รายการ ({totalUnits.toLocaleString()} หน่วย)
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {sortedTemplates.map((t) => {
                    const active = t.id === activeTemplate.id;
                    const ord = t.items.filter((it) => itemTotal(it) > 0).length;
                    const units = t.items.reduce((s, it) => s + itemTotal(it), 0);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          onSelectTemplate(t.id);
                          setGroupFilter('');
                          setPage(1);
                        }}
                        className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition flex items-center gap-1.5 ${
                          active
                            ? 'bg-teal-700 text-white border-teal-700 shadow-sm'
                            : 'bg-zinc-50 dark:bg-slate-900 hover:bg-zinc-100 dark:hover:bg-slate-800 text-zinc-800 dark:text-zinc-200 border-zinc-200 dark:border-slate-700'
                        }`}
                      >
                        <span>{t.id}</span>
                        <span className={`text-[11px] px-1.5 py-0.5 rounded-full tabular-nums ${active ? 'bg-teal-600 text-teal-50' : 'bg-white dark:bg-slate-800 text-zinc-500 border border-zinc-200 dark:border-slate-700'}`}>
                          {t.items.length} SKU
                        </span>
                        {ord > 0 && (
                          <span className={`text-[11px] px-1.5 py-0.5 rounded-full tabular-nums font-semibold ${active ? 'bg-amber-400 text-zinc-900' : 'bg-emerald-100 text-emerald-800'}`}>
                            {units.toLocaleString()}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <div className="inline-flex h-7 rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 p-0.5 gap-0.5">
                    <button
                      type="button"
                      onClick={onToggleGroup}
                      className={`h-full px-2 rounded-md text-xs font-medium transition ${showGroup ? 'bg-white dark:bg-teal-700 text-teal-800 dark:text-white shadow-sm' : 'text-zinc-500'}`}
                    >
                      Group
                    </button>
                    <button
                      type="button"
                      onClick={onToggleNote}
                      className={`h-full px-2 rounded-md text-xs font-medium transition ${showNote ? 'bg-white dark:bg-teal-700 text-teal-800 dark:text-white shadow-sm' : 'text-zinc-500'}`}
                    >
                      Promo/Note
                    </button>
                  </div>

                </div>
              </div>
            </div>
          )}

          {/* Streamlined Toolbar (secondary tools grouped under เครื่องมือ ▾) */}
          <div className="bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 shadow-soft shrink-0 flex flex-wrap 2xl:flex-nowrap items-center gap-1.5 justify-between">
            <div className="flex flex-wrap 2xl:flex-nowrap items-center gap-2 flex-1 min-w-0">
              <div className="relative flex-1 min-w-[180px] max-w-[280px]">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  onKeyDown={(e) => {
                    if (e.nativeEvent.isComposing) return;
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      focusCell(0, 0);
                    } else if (e.key === 'Escape') {
                      e.currentTarget.blur();
                    }
                  }}
                  type="text"
                  placeholder="ค้นหา SKU / ชื่อ... (กด /)"
                  className="w-full h-9 pl-8 pr-2.5 text-xs sm:text-sm border border-zinc-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                />
              </div>
              <select
                value={groupFilter}
                onChange={(e) => {
                  setGroupFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 px-2.5 text-xs sm:text-sm border border-zinc-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 max-w-[180px]"
              >
                <option value="">ทุกกลุ่มสินค้า ({groups.length})</option>
                {groups.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
              <label className="inline-flex items-center gap-1.5 h-9 px-2.5 text-xs font-medium cursor-pointer select-none whitespace-nowrap rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900">
                <input type="checkbox" checked={onlyOrdered} onChange={(e) => { setOnlyOrdered(e.target.checked); setPage(1); }} className="rounded accent-teal-700" />
                เฉพาะที่สั่ง
              </label>
              <label className="inline-flex items-center gap-1.5 h-9 px-2.5 text-xs font-medium text-amber-800 dark:text-amber-300 cursor-pointer select-none whitespace-nowrap rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30">
                <input type="checkbox" checked={onlyInvalid} onChange={(e) => { setOnlyInvalid(e.target.checked); setPage(1); }} className="rounded accent-amber-600" />
                Multiple ผิด (<span className="font-bold tabular-nums">{invalidCount}</span>)
              </label>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {commandPaletteEnabled && (
                <button
                  type="button"
                  onClick={onOpenCommandPalette}
                  title={`เปิดช่องคำสั่งด่วน (${modLabel}+K)`}
                  className={`h-9 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition ${
                    commandOpen
                      ? 'border-teal-600 bg-teal-700 text-white shadow-sm'
                      : 'border-teal-200 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/40 hover:bg-teal-100 dark:hover:bg-teal-900/50 text-teal-800 dark:text-teal-200'
                  }`}
                >
                  <Terminal className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">คำสั่ง</span>
                  <kbd className={`text-[10px] font-mono px-1 py-0.5 rounded border ${
                      commandOpen
                        ? 'bg-teal-800 text-teal-100 border-teal-500'
                        : 'bg-white/80 dark:bg-slate-900 border-teal-200 dark:border-teal-700'
                    }`}>
                    {modLabel}K
                  </kbd>
                </button>
              )}
              <div className="inline-flex h-9 rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 overflow-hidden">
                <button type="button" disabled={!canUndo} onClick={onUndo} title={`Undo (${modLabel}+Z)`} className="w-9 h-full inline-flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-slate-800 disabled:opacity-35 border-r border-zinc-200 dark:border-slate-700">
                  <Undo2 className="w-4 h-4" />
                </button>
                <button type="button" disabled={!canRedo} onClick={onRedo} title={`Redo (${modLabel}+Shift+Z)`} className="w-9 h-full inline-flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-slate-800 disabled:opacity-35">
                  <Redo2 className="w-4 h-4" />
                </button>
              </div>
              <button type="button" onClick={onAutoRound} className="h-9 px-2.5 rounded-lg border border-zinc-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-zinc-50 dark:hover:bg-slate-800 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap">
                <Wand2 className="w-3.5 h-3.5" /> ปัด Multiple
              </button>
              <button type="button" onClick={onClearTemplate} className="h-9 px-2.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-700 dark:text-rose-300 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap">
                <Eraser className="w-3.5 h-3.5" /> ล้างจำนวน
              </button>

              {/* Consolidated Secondary Tools Dropdown */}
              <div ref={toolsMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setToolsMenuOpen((o) => !o)}
                  aria-expanded={toolsMenuOpen}
                  className={`h-9 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition ${
                    toolsMenuOpen || globalSearch
                      ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200'
                      : 'border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 hover:bg-zinc-100 dark:hover:bg-slate-800 text-zinc-700 dark:text-zinc-200'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">เครื่องมือ</span>
                  <ChevronDown className="w-3 h-3 opacity-70" />
                </button>
                {toolsMenuOpen && (
                  <div className="absolute right-0 mt-1.5 w-56 rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-[#16202c] shadow-xl z-40 py-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() => { setToolsMenuOpen(false); onOpenPresets(); }}
                      className="w-full px-3 py-2 text-left hover:bg-zinc-100 dark:hover:bg-slate-800 flex items-center gap-2 text-zinc-800 dark:text-zinc-200"
                    >
                      <Bookmark className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" /> ชุดสั่ง (Presets)
                    </button>
                    <button
                      type="button"
                      onClick={() => { setToolsMenuOpen(false); onOpenPar(); }}
                      className="w-full px-3 py-2 text-left hover:bg-zinc-100 dark:hover:bg-slate-800 flex items-center gap-2 text-zinc-800 dark:text-zinc-200"
                    >
                      <Calculator className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" /> คำนวณ Par Level
                    </button>
                    <button
                      type="button"
                      onClick={() => { setToolsMenuOpen(false); onOpenHistory(); }}
                      className="w-full px-3 py-2 text-left hover:bg-zinc-100 dark:hover:bg-slate-800 flex items-center gap-2 text-zinc-800 dark:text-zinc-200"
                    >
                      <History className="w-3.5 h-3.5 text-zinc-500" /> ประวัติเวอร์ชัน (Snapshots)
                    </button>
                    <div className="my-1 border-t border-zinc-100 dark:border-slate-800" />
                    <label className="w-full px-3 py-2 hover:bg-zinc-100 dark:hover:bg-slate-800 flex items-center justify-between gap-2 cursor-pointer text-zinc-800 dark:text-zinc-200">
                      <span>ค้นหาข้ามทุก Template</span>
                      <input
                        type="checkbox"
                        checked={globalSearch}
                        onChange={(e) => { setGlobalSearch(e.target.checked); setPage(1); }}
                        className="rounded accent-sky-600"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => { setToolsMenuOpen(false); setViewMode((m) => (m === 'table' ? 'cards' : 'table')); }}
                      className="w-full px-3 py-2 text-left hover:bg-zinc-100 dark:hover:bg-slate-800 flex items-center gap-2 text-zinc-800 dark:text-zinc-200"
                    >
                      {viewMode === 'cards' ? <Table2 className="w-3.5 h-3.5" /> : <LayoutGrid className="w-3.5 h-3.5" />}
                      {viewMode === 'cards' ? 'สลับเป็นมุมมองตาราง' : 'สลับเป็นมุมมองการ์ด'}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setToolsMenuOpen(false); onToggleCompact(); }}
                      className="w-full px-3 py-2 text-left hover:bg-zinc-100 dark:hover:bg-slate-800 flex items-center gap-2 text-zinc-800 dark:text-zinc-200"
                    >
                      {compactMode ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
                      {compactMode ? 'แสดงแถบเลือก Template' : 'ซ่อนแถบ Template (Compact)'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Table */}
      <div className={`flex-1 min-h-[260px] flex flex-col overflow-hidden ${isFocusMode ? "terminal-mouse-lock bg-[#000000] border border-[#262626] rounded-lg" : "bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-xl shadow-soft"}`}>
        {!isFocusMode && viewMode === 'cards' ? (
          <div className="flex-1 min-h-0 overflow-auto p-2.5 space-y-2.5 scrollbar-thin">
            <div className="sticky top-0 z-10 flex items-center gap-1.5 overflow-x-auto pb-2 bg-white/95 dark:bg-[#131b26]/95 backdrop-blur-sm">
              <span className="text-[11px] text-zinc-500 whitespace-nowrap mr-1">วันส่ง:</span>
              {headerTpl.days.map((d, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCardDayIdx(idx)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap border transition ${
                    cardDayIdx === idx
                      ? 'bg-teal-700 text-white border-teal-700'
                      : 'bg-zinc-50 dark:bg-slate-900 border-zinc-200 dark:border-slate-700 text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  {d.date ? d.date.slice(0, 5) : `D${idx + 1}`}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {slice.map(({ tpl, it }) => {
                const safeDay = Math.min(cardDayIdx, Math.max(0, tpl.days.length - 1));
                const step = Math.max(1, Number(it.m) || 1);
                const qty = Number(it.q[safeDay]) || 0;
                const total = itemTotal(it);
                const cellBad = qty > 0 && step > 1 && qty % step !== 0;
                const cardCellKey = `card-${tpl.id}-${it.c}-${safeDay}`;
                return (
                  <div
                    key={`${tpl.id}-${it.c}-card`}
                    className={`rounded-xl border p-3 bg-white dark:bg-slate-900/60 transition ${
                      cellBad
                        ? 'border-amber-400 bg-amber-50/40 dark:bg-amber-950/20'
                        : qty > 0
                        ? 'border-teal-300 dark:border-teal-700 bg-teal-50/30 dark:bg-teal-950/15'
                        : 'border-zinc-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[11px] font-mono text-zinc-500">
                          {isGlobal && <span className="px-1.5 py-0.5 rounded bg-sky-100 text-sky-800 font-semibold">{tpl.id}</span>}
                          <span>{it.c}</span>
                          <span>· Mult {step}</span>
                        </div>
                        <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5 leading-snug">{it.d}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-[10px] text-zinc-400">รวมสัปดาห์</div>
                        <div className={`text-sm font-bold tabular-nums ${total > 0 ? 'text-teal-700 dark:text-teal-400' : 'text-zinc-400'}`}>
                          {total.toLocaleString()}
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onSetQuantities([{ tplId: tpl.id, skuCode: it.c, dayIdx: safeDay, qty: Math.max(0, qty - step) }], { recordHistory: true })}
                          className="w-9 h-9 rounded-lg border border-zinc-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-zinc-100 inline-flex items-center justify-center"
                          aria-label="ลดจำนวน"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <input
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          autoComplete="off"
                          value={qty === 0 ? '' : String(qty)}
                          placeholder="0"
                          onFocus={(e) => {
                            cellUndoRecordedRef.current = null;
                            e.currentTarget.select();
                          }}
                          onKeyDown={allowDigitsOnlyKeyDown}
                          onChange={(e) => commitSingleCellEdit(tpl.id, it.c, safeDay, sanitizeDigits(e.target.value), cardCellKey)}
                          className={`qty-input h-9 text-sm font-semibold ${cellBad ? 'invalid-mult' : qty > 0 ? 'has-value' : ''}`}
                        />
                        <button
                          type="button"
                          onClick={() => onSetQuantities([{ tplId: tpl.id, skuCode: it.c, dayIdx: safeDay, qty: qty + step }], { recordHistory: true })}
                          className="w-9 h-9 rounded-lg bg-teal-700 hover:bg-teal-800 text-white inline-flex items-center justify-center"
                          aria-label="เพิ่มจำนวน"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onFillRowWeek(tpl.id, it.c)}
                        className="px-2.5 py-1.5 rounded-lg bg-zinc-100 dark:bg-slate-800 hover:bg-teal-100 text-[11px] font-medium"
                      >
                        เติมทั้งสัปดาห์
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            {slice.length === 0 && (
              <div className="py-12 text-center text-sm text-zinc-400">ไม่พบรายการที่ตรงกับเงื่อนไขการค้นหา</div>
            )}
          </div>
        ) : (
        <div data-order-table-scroll="true" className="flex-1 min-h-0 overflow-auto scrollbar-thin">
          <table className={`w-full text-sm border-collapse ${isFocusMode ? "min-w-[840px]" : "min-w-[960px]"}`}>
            <thead className={`sticky top-0 z-20 border-b ${isFocusMode ? "bg-[#0a0a0a] border-[#262626]" : "bg-zinc-50 dark:bg-slate-900 border-zinc-200 dark:border-slate-800"}`}>
              <tr className={`text-[11px] border-b ${isFocusMode ? "bg-[#0a0a0a] text-[#a1a1a1] border-[#262626]" : "bg-zinc-100 dark:bg-slate-800 text-zinc-500 dark:text-slate-400 border-zinc-200 dark:border-slate-700"}`}>
                <th className={`sticky-col-1 px-1.5 py-1 text-center w-[44px] ${isFocusMode ? "bg-[#0a0a0a]" : "bg-zinc-100 dark:bg-slate-800"}`}>#</th>
                <th className={`sticky-col-2 px-2.5 py-1 text-left min-w-[200px] ${isFocusMode ? "bg-[#0a0a0a]" : "bg-zinc-100 dark:bg-slate-800"}`}>SO Number →</th>
                {effShowGroup && <th className="px-2 py-1.5" />}
                {effShowNote && <th className="px-2 py-1.5" />}
                <th className="px-2 py-1.5" />
                {headerTpl.days.map((d, idx) => (
                  <th
                    key={idx}
                    className={`px-1.5 py-1 text-center transition-colors ${
                      !isFocusMode && activeCell.col === idx ? 'bg-teal-100/70 dark:bg-teal-900/40' : ''
                    }`}
                  >
                    <span
                      title="SO Number ถูกล็อกไม่ให้แก้ไข"
                      className="inline-block w-[78px] truncate text-center text-[10px] font-mono text-zinc-600 dark:text-slate-300 bg-zinc-200/60 dark:bg-slate-900/70 border border-zinc-200 dark:border-slate-700 rounded px-1.5 py-0.5 select-all cursor-default"
                    >
                      {d.so || '—'}
                    </span>
                  </th>
                ))}
                {!isFocusMode && <th className="px-2 py-1.5" />}
                <th className={`sticky-col-right px-2 py-1.5 ${isFocusMode ? "bg-[#0a0a0a]" : "bg-zinc-100 dark:bg-slate-800"}`} />
              </tr>
              <tr className={`text-[11px] font-semibold ${isFocusMode ? "bg-[#0a0a0a] text-zinc-100" : "bg-zinc-50 dark:bg-slate-900 text-zinc-700 dark:text-zinc-200"}`}>
                <th className={`sticky-col-1 px-1.5 py-1.5 text-center w-[44px] ${isFocusMode ? "bg-[#0a0a0a]" : "bg-zinc-50 dark:bg-slate-900"}`}>Line</th>
                <th className={`sticky-col-2 px-2.5 py-1.5 text-left min-w-[200px] ${isFocusMode ? "bg-[#0a0a0a]" : "bg-zinc-50 dark:bg-slate-900"}`}>รหัส / ชื่อสินค้า</th>
                {effShowGroup && <th className="px-2 py-2 text-left">Group</th>}
                {effShowNote && <th className="px-2 py-2 text-left min-w-[140px]">Promo / Note</th>}
                <th className="px-2 py-2 text-right">Mult</th>
                {headerTpl.days.map((d, idx) => {
                  const isActiveCol = !isFocusMode && activeCell.col === idx;
                  return (
                    <th
                      key={idx}
                      className={`px-1.5 ${isFocusMode ? 'py-1.5' : 'py-2'} text-center whitespace-nowrap transition-colors ${
                        isActiveCol
                          ? 'bg-teal-100 dark:bg-teal-900/60 text-teal-900 dark:text-teal-200'
                          : ''
                      }`}
                    >
                      <div className="inline-flex flex-col items-center gap-0.5">
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          {isFocusMode && (
                            <span className="font-mono text-[10px] font-semibold px-1 py-0 rounded bg-white text-black">
                              #{idx + 1}
                            </span>
                          )}
                          {getThaiWeekdayShort(d.date) && (
                            <span className={`text-[10px] font-semibold px-1 py-0 rounded ${
                              isFocusMode
                                ? 'bg-[#171717] text-[#ededed] border border-[#333333]'
                                : 'bg-zinc-200/80 dark:bg-slate-800 text-zinc-700 dark:text-slate-200'
                            }`}>
                              {getThaiWeekdayShort(d.date)}
                            </span>
                          )}
                          <span>{d.date ? d.date.slice(0, 5) : `D${idx + 1}`}</span>
                        </span>
                        {idx > 0 && !isGlobal && !isFocusMode && (
                          <button
                            type="button"
                            onClick={() => onCopyPrevDay(headerTpl.id, idx)}
                            title="คัดลอกยอดจากวันก่อนหน้า"
                            className="text-[10px] text-teal-700 dark:text-teal-400 hover:underline inline-flex items-center gap-0.5 font-normal"
                          >
                            <Copy className="w-2.5 h-2.5" /> คัดลอก
                          </button>
                        )}
                      </div>
                    </th>
                  );
                })}
                {!isFocusMode && <th className="px-2 py-2 text-center">ด่วน</th>}
                <th className={`sticky-col-right px-3 py-2 text-right border-l ${isFocusMode ? "bg-[#0a0a0a] border-[#262626]" : "bg-zinc-50 dark:bg-slate-900 border-zinc-200 dark:border-slate-700"}`}>รวม</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isFocusMode ? "divide-[#1a1a1a]" : "divide-zinc-100 dark:divide-slate-800/80"}`}>
              {slice.map(({ tpl, it }, rowIdx) => {
                const total = itemTotal(it);
                const bad = itemHasInvalidMult(it);
                const isActiveRow = !isFocusMode && activeCell.row === rowIdx;
                const isCmdTargetRow = tpl.id === activeTemplate.id && cmdPreviewSkuSet.has(it.c);
                const stickyBg = isFocusMode
                  ? isCmdTargetRow
                    ? 'bg-[#141414]'
                    : 'bg-[#000000]'
                  : isCmdTargetRow
                    ? 'bg-cyan-50 dark:bg-[#0e2a36]'
                    : isActiveRow
                      ? 'bg-teal-50 dark:bg-[#13262e]'
                      : bad
                        ? 'bg-amber-50 dark:bg-[#241e13]'
                        : 'bg-white dark:bg-[#131b26]';
                return (
                  <tr
                    key={`${tpl.id}-${it.c}`}
                    data-sku={it.c}
                    className={`transition-colors ${
                      isFocusMode
                        ? isCmdTargetRow
                          ? 'bg-[#141414] ring-1 ring-inset ring-white/80'
                          : 'bg-[#000000]'
                        : isCmdTargetRow
                          ? 'bg-cyan-50 dark:bg-[#0e2a36] ring-1 ring-inset ring-cyan-400/70'
                          : isActiveRow
                            ? 'bg-teal-50 dark:bg-[#13262e]'
                            : bad
                              ? 'bg-amber-50 dark:bg-[#241e13]'
                              : 'bg-white dark:bg-[#131b26] hover:bg-zinc-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className={`sticky-col-1 px-1.5 py-1 text-center text-[11px] tabular-nums ${stickyBg} ${isActiveRow ? 'text-teal-700 dark:text-teal-300 font-semibold' : 'text-zinc-500 dark:text-slate-300'}`}>
                      {it.l}
                    </td>
                    <td className={`sticky-col-2 px-2.5 ${isFocusMode ? 'py-0.5 min-w-[220px] max-w-[310px]' : 'py-1 min-w-[200px]'} ${stickyBg}`}>
                      {isFocusMode ? (
                        <div className="flex items-baseline gap-1.5 min-w-0">
                          <span className="font-mono text-[10px] text-zinc-600 dark:text-slate-300 shrink-0">{it.c}</span>
                          <span className="text-xs font-medium text-zinc-800 dark:text-zinc-100 truncate" title={it.d}>{it.d}</span>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-1.5">
                            {isGlobal && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-900/50 text-sky-800 dark:text-sky-300">
                                {tpl.id}
                              </span>
                            )}
                            <span className="font-mono text-[11px] text-zinc-500 dark:text-slate-400">{it.c}</span>
                          </div>
                          <div className="text-xs font-medium text-zinc-800 dark:text-zinc-100 leading-snug">{it.d}</div>
                        </>
                      )}
                    </td>
                    {effShowGroup && <td className="px-2 py-2 text-xs text-zinc-500 dark:text-slate-400 whitespace-nowrap">{it.g}</td>}
                    {effShowNote && (
                      <td className={`px-2 ${isFocusMode ? 'py-0.5 min-w-[120px] max-w-[165px]' : 'py-1 min-w-[130px]'}`}>
                        {isFocusMode ? (
                          <div
                            className="text-[11px] text-[#a1a1a1] truncate"
                            title={[it.p, it.n].filter(Boolean).join(' · ') || ''}
                          >
                            {it.p ? (
                              <>
                                <span className="text-white font-medium">{it.p}</span>
                                {it.n ? ` · ${it.n}` : ''}
                              </>
                            ) : (
                              it.n || '—'
                            )}
                          </div>
                        ) : (
                          <>
                            {it.p && <div className="text-[10px] text-amber-700 dark:text-amber-400 font-medium truncate max-w-[160px]" title={it.p}>{it.p}</div>}
                            <div className="text-[11px] text-zinc-500 dark:text-slate-400 truncate max-w-[160px]" title={it.n || ''}>
                              {it.n || (it.p ? '' : '—')}
                            </div>
                          </>
                        )}
                      </td>
                    )}
                    <td className={`px-2 ${isFocusMode ? "py-0.5" : "py-2"} text-right text-xs text-zinc-500 tabular-nums`}>{it.m}</td>
                    {headerTpl.days.map((_, colIdx) => {
                      if (colIdx >= tpl.days.length) {
                        return <td key={colIdx} className="px-1.5 py-2 text-center text-zinc-300">—</td>;
                      }
                      const v = Number(it.q[colIdx]) || 0;
                      const cellBad = v > 0 && it.m > 1 && v % it.m !== 0;
                      const isRovingTarget = activeCell.row === rowIdx && activeCell.col === colIdx;
                      const cellKey = `${tpl.id}-${it.c}-${colIdx}`;
                      const isCmdTargetCell = isCmdTargetRow && cmdPreviewDaySet.has(colIdx);
                      const isCmdFlashCell = cmdFlashSet.has(cellKey);
                      return (
                        <td key={colIdx} className={`px-1 ${isFocusMode ? "py-0.5" : "py-1"} text-center`}>
                          <input
                            data-cell={`${rowIdx}-${colIdx}`}
                            tabIndex={isRovingTarget ? 0 : -1}
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            autoComplete="off"
                            value={v === 0 ? '' : String(v)}
                            placeholder="0"
                            onFocus={(e) => {
                              setActiveCell({ row: rowIdx, col: colIdx });
                              cellUndoRecordedRef.current = null;
                              e.currentTarget.select();
                            }}
                            onKeyDown={(e) => handleCellKeyDown(e, rowIdx, colIdx, tpl, it, v)}
                            onChange={(e) => commitSingleCellEdit(tpl.id, it.c, colIdx, sanitizeDigits(e.target.value), cellKey)}
                            className={`qty-input transition-all duration-300 ${isFocusMode ? "!py-0 !h-6 text-[11px]" : ""} ${cellBad ? 'invalid-mult' : v > 0 ? 'has-value' : ''} ${
                              isCmdFlashCell
                                ? isFocusMode
                                  ? 'terminal-flash-cell'
                                  : '!bg-emerald-500/25 !border-emerald-400 ring-2 ring-emerald-400/70'
                                : isCmdTargetCell
                                  ? isFocusMode
                                    ? 'terminal-target-cell'
                                    : 'ring-2 ring-cyan-400 dark:ring-cyan-400'
                                  : ''
                            }`}
                          />
                        </td>
                      );
                    })}
                    {!isFocusMode && (
                      <td className="px-2 py-2 text-center whitespace-nowrap">
                        <button type="button" onClick={() => onFillRowWeek(tpl.id, it.c)} title="เติมยอดวันแรกให้ครบสัปดาห์" className="text-[11px] px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-slate-800 hover:bg-teal-100 dark:hover:bg-teal-900/50 text-zinc-700 dark:text-zinc-300 mr-1">
                          ทุกวัน
                        </button>
                        <button type="button" onClick={() => onClearRow(tpl.id, it.c)} title="ล้างแถวนี้" className="text-[11px] px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-slate-800 hover:bg-rose-100 dark:hover:bg-rose-950/50 text-rose-600">
                          ×
                        </button>
                      </td>
                    )}
                    <td className={`sticky-col-right px-3 ${isFocusMode ? "py-0.5 text-xs" : "py-2"} text-right tabular-nums font-bold border-l border-zinc-200 dark:border-slate-700 ${stickyBg} ${isFocusMode ? (total > 0 ? 'text-white' : 'text-zinc-500') : (total > 0 ? 'text-teal-700 dark:text-teal-400' : 'text-zinc-400 dark:text-slate-400')}`}>
                      {total.toLocaleString()}
                    </td>
                  </tr>
                );
              })}
              {slice.length === 0 && (
                <tr>
                  <td colSpan={(isFocusMode ? 5 : 6) + headerTpl.days.length + (effShowGroup ? 1 : 0) + (effShowNote ? 1 : 0)} className="px-4 py-12 text-center text-sm text-zinc-400">
                    ไม่พบรายการที่ตรงกับเงื่อนไขการค้นหา
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot className={`sticky bottom-0 z-10 border-t-2 text-xs font-semibold ${
              isFocusMode
                ? 'bg-[#0a0a0a] text-white border-[#262626]'
                : 'bg-teal-50 dark:bg-[#13202a] text-teal-950 dark:text-teal-50 border-teal-200 dark:border-teal-800/80'
            }`}>
              <tr>
                <td className={`sticky-col-1 px-2 ${isFocusMode ? 'bg-[#0a0a0a] py-1.5' : 'bg-teal-50 dark:bg-[#13202a] py-2.5'}`} />
                <td className={`sticky-col-2 px-2.5 ${isFocusMode ? 'bg-[#0a0a0a] py-1.5' : 'bg-teal-50 dark:bg-[#13202a] py-2'}`}>รวมตามตัวกรอง ({filteredEntries.length} รายการ)</td>
                {effShowGroup && <td className={isFocusMode ? 'bg-[#0a0a0a]' : 'bg-teal-50 dark:bg-[#13202a]'} />}
                {effShowNote && <td className={isFocusMode ? 'bg-[#0a0a0a]' : 'bg-teal-50 dark:bg-[#13202a]'} />}
                <td className={isFocusMode ? 'bg-[#0a0a0a]' : 'bg-teal-50 dark:bg-[#13202a]'} />
                {footerTotals.byDay.map((v, idx) => (
                  <td key={idx} className={`px-2 text-right tabular-nums ${isFocusMode ? 'bg-[#0a0a0a] py-1.5 text-zinc-100' : 'bg-teal-50 dark:bg-[#13202a] py-2.5 text-teal-900 dark:text-teal-100'}`}>{v.toLocaleString()}</td>
                ))}
                {!isFocusMode && <td className="bg-teal-50 dark:bg-[#13202a]" />}
                <td className={`sticky-col-right px-3 text-right tabular-nums border-l text-sm font-bold ${
                  isFocusMode
                    ? 'bg-white text-black border-white py-1.5'
                    : 'bg-teal-100 dark:bg-teal-950 border-teal-200 dark:border-teal-800 text-teal-900 dark:text-teal-300 py-2.5'
                }`}>
                  {footerTotals.grand.toLocaleString()}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
        )}

        {/* Pagination (auto-hidden when all items fit on a single page) */}
        {totalPages > 1 && isFocusMode && (
          <div className="border-t border-[#262626] px-3 py-1 bg-[#0a0a0a] shrink-0 flex items-center justify-between text-[10px] font-mono text-zinc-300 tabular-nums">
            <span>ROWS {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filteredEntries.length)} / {filteredEntries.length}</span>
            <span>PAGE {safePage} / {totalPages} · พิมพ์ <strong className="text-white">pn</strong> (ถัดไป) / <strong className="text-white">pp</strong> (ก่อนหน้า)</span>
          </div>
        )}
        {totalPages > 1 && !isFocusMode && (
        <div className="border-t border-zinc-200 dark:border-slate-800 px-3 py-1.5 bg-zinc-50 dark:bg-slate-900/60 shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-[11px] text-zinc-600 dark:text-slate-400">
          <div className="tabular-nums">
            แสดง {filteredEntries.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filteredEntries.length)} จาก {filteredEntries.length} รายการ
          </div>
          <div className="flex items-center gap-2">
            <span>แสดงต่อหน้า:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="px-2 py-1 border border-zinc-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900"
            >
              <option value={50}>50</option>
              <option value={100}>100</option>
              <option value={250}>250</option>
              <option value={1000}>ทั้งหมด</option>
            </select>
            <button type="button" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)} className="px-2.5 py-1 rounded-lg border border-zinc-300 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40">ก่อนหน้า</button>
            <span className="px-1 tabular-nums font-medium">{safePage} / {totalPages}</span>
            <button type="button" disabled={safePage >= totalPages} onClick={() => setPage((p) => p + 1)} className="px-2.5 py-1 rounded-lg border border-zinc-300 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40">ถัดไป</button>
          </div>
        </div>
        )}
      </div>
    </div>
  );
}
