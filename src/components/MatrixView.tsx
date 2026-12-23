import { Copy } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { QuantityPatch } from '../application/setQuantities';
import type { CommandFilterPayload, CommandPreviewTarget } from './CommandDialog';
import { MatrixCardGrid } from './matrix/MatrixCardGrid';
import { MatrixToolbar } from './matrix/MatrixToolbar';
import { OrderTerminalBar } from './matrix/OrderTerminalBar';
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
  const cellUndoRecordedRef = useRef<string | null>(null);

  // Auto-Focus Mode: collapse heavy top chrome & quick-action column when Command Mode is open
  const isFocusMode = commandOpen;
  const effShowGroup = isFocusMode ? false : showGroup;
  const effShowNote = isFocusMode ? true : showNote;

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
        <OrderTerminalBar
          sortedTemplates={sortedTemplates}
          activeTemplate={activeTemplate}
          search={search}
          onlyOrdered={onlyOrdered}
          onlyInvalid={onlyInvalid}
          invalidCount={invalidCount}
          groupFilter={groupFilter}
          orderedSkus={orderedSkus}
          totalUnits={totalUnits}
          safePage={safePage}
          totalPages={totalPages}
        />
      ) : (
        <MatrixToolbar
          sortedTemplates={sortedTemplates}
          activeTemplate={activeTemplate}
          onSelectTemplate={(id) => {
            onSelectTemplate(id);
            setGroupFilter('');
            setPage(1);
          }}
          compactMode={compactMode}
          onToggleCompact={onToggleCompact}
          showGroup={showGroup}
          showNote={showNote}
          onToggleGroup={onToggleGroup}
          onToggleNote={onToggleNote}
          orderedSkus={orderedSkus}
          totalUnits={totalUnits}
          search={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          groupFilter={groupFilter}
          groups={groups}
          onGroupFilterChange={(val) => {
            setGroupFilter(val);
            setPage(1);
          }}
          onlyOrdered={onlyOrdered}
          onOnlyOrderedChange={(checked) => {
            setOnlyOrdered(checked);
            setPage(1);
          }}
          onlyInvalid={onlyInvalid}
          onOnlyInvalidChange={(checked) => {
            setOnlyInvalid(checked);
            setPage(1);
          }}
          invalidCount={invalidCount}
          globalSearch={globalSearch}
          onGlobalSearchChange={(checked) => {
            setGlobalSearch(checked);
            setPage(1);
          }}
          viewMode={viewMode}
          onToggleViewMode={() => setViewMode((m) => (m === 'table' ? 'cards' : 'table'))}
          canUndo={canUndo}
          canRedo={canRedo}
          onUndo={onUndo}
          onRedo={onRedo}
          onAutoRound={onAutoRound}
          onClearTemplate={onClearTemplate}
          onOpenPresets={onOpenPresets}
          onOpenPar={onOpenPar}
          onOpenHistory={onOpenHistory}
          commandPaletteEnabled={commandPaletteEnabled}
          commandOpen={commandOpen}
          onOpenCommandPalette={onOpenCommandPalette}
          modLabel={modLabel}
          searchInputRef={searchInputRef}
          onFocusFirstCell={() => focusCell(0, 0)}
        />
      )}

      {/* Table */}
      <div className={`flex-1 min-h-[260px] flex flex-col overflow-hidden ${isFocusMode ? "terminal-mouse-lock bg-[#000000] border border-[#262626] rounded-lg" : "bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-xl shadow-soft"}`}>
        {!isFocusMode && viewMode === 'cards' ? (
          <MatrixCardGrid
            headerTpl={headerTpl}
            slice={slice}
            isGlobal={isGlobal}
            cardDayIdx={cardDayIdx}
            onSelectCardDay={setCardDayIdx}
            onSetQuantities={onSetQuantities}
            onFillRowWeek={onFillRowWeek}
            onCommitSingleCellEdit={commitSingleCellEdit}
            onResetCellUndoRef={() => {
              cellUndoRecordedRef.current = null;
            }}
            onAllowDigitsOnlyKeyDown={allowDigitsOnlyKeyDown}
            sanitizeDigits={sanitizeDigits}
          />
        ) : (
        <div data-order-table-scroll="true" className="flex-1 min-h-0 overflow-auto scrollbar-thin">
          <table className={`w-full text-sm border-collapse ${isFocusMode ? "terminal-grid-table table-auto" : "min-w-[960px]"}`}>
            <thead className={`sticky top-0 z-20 border-b ${isFocusMode ? "bg-[#0a0a0a] border-[#262626]" : "bg-zinc-50 dark:bg-slate-900 border-zinc-200 dark:border-slate-800"}`}>
              <tr className={`border-b ${isFocusMode ? "text-[10px] bg-[#050505] text-[#737373] border-[#1f1f1f]" : "text-[11px] bg-zinc-100 dark:bg-slate-800 text-zinc-500 dark:text-slate-400 border-zinc-200 dark:border-slate-700"}`}>
                <th className={`sticky-col-1 px-1 py-1 text-center ${isFocusMode ? "w-[40px] bg-[#050505]" : "w-[44px] bg-zinc-100 dark:bg-slate-800"}`}>#</th>
                <th className={`sticky-col-2 px-2 py-1 text-left font-normal ${isFocusMode ? "min-w-[175px] bg-[#050505]" : "min-w-[200px] bg-zinc-100 dark:bg-slate-800"}`}>SO Number</th>
                {effShowGroup && <th className="px-2 py-1" />}
                {effShowNote && <th className="px-2 py-1" />}
                <th className="px-1.5 py-1" />
                {headerTpl.days.map((d, idx) => (
                  <th
                    key={idx}
                    className={`${isFocusMode ? 'px-1 py-1' : 'px-1.5 py-1'} text-center transition-colors ${
                      !isFocusMode && activeCell.col === idx ? 'bg-teal-100/70 dark:bg-teal-900/40' : ''
                    }`}
                  >
                    {isFocusMode ? (
                      <span
                        title="SO Number ถูกล็อกไม่ให้แก้ไข"
                        className="block truncate text-[9.5px] font-mono font-normal text-[#8a8a8a] tracking-tight tabular-nums"
                      >
                        {d.so || '—'}
                      </span>
                    ) : (
                      <span
                        title="SO Number ถูกล็อกไม่ให้แก้ไข"
                        className="inline-block w-[78px] truncate text-center text-[10px] font-mono text-zinc-600 dark:text-slate-300 bg-zinc-200/60 dark:bg-slate-900/70 border border-zinc-200 dark:border-slate-700 rounded px-1.5 py-0.5 select-all cursor-default"
                      >
                        {d.so || '—'}
                      </span>
                    )}
                  </th>
                ))}
                {!isFocusMode && <th className="px-2 py-1.5" />}
                <th className={`sticky-col-right px-2 py-1 ${isFocusMode ? "bg-[#050505]" : "bg-zinc-100 dark:bg-slate-800"}`} />
              </tr>
              <tr className={`text-[11px] font-semibold ${isFocusMode ? "bg-[#0a0a0a] text-[#ededed]" : "bg-zinc-50 dark:bg-slate-900 text-zinc-700 dark:text-zinc-200"}`}>
                <th className={`sticky-col-1 px-1 py-1.5 text-center ${isFocusMode ? "w-[40px] bg-[#0a0a0a] text-[#a1a1a1] font-mono text-[10px]" : "w-[44px] bg-zinc-50 dark:bg-slate-900"}`}>Line</th>
                <th className={`sticky-col-2 px-2 py-1.5 text-left ${isFocusMode ? "min-w-[175px] bg-[#0a0a0a]" : "min-w-[200px] bg-zinc-50 dark:bg-slate-900"}`}>รหัส / ชื่อสินค้า</th>
                {effShowGroup && <th className="px-2 py-2 text-left">Group</th>}
                {effShowNote && <th className={`px-2 ${isFocusMode ? 'py-1.5 px-2.5 min-w-[140px]' : 'py-2 min-w-[140px]'} text-left`}>Promo / Note</th>}
                <th className={`${isFocusMode ? 'px-2 py-1.5 w-[42px] text-[#a1a1a1]' : 'px-2 py-2'} text-right`}>Mult</th>
                {headerTpl.days.map((d, idx) => {
                  const isActiveCol = !isFocusMode && activeCell.col === idx;
                  const weekday = getThaiWeekdayShort(d.date);
                  return (
                    <th
                      key={idx}
                      className={`${isFocusMode ? 'px-1 py-1 w-[62px]' : 'px-1.5 py-2'} text-center whitespace-nowrap transition-colors ${
                        isActiveCol
                          ? 'bg-teal-100 dark:bg-teal-900/60 text-teal-900 dark:text-teal-200'
                          : ''
                      }`}
                    >
                      {isFocusMode ? (
                        <div className="flex flex-col items-center leading-tight">
                          <span className="inline-flex items-center gap-1 font-mono text-[10px]">
                            <span className="text-white font-bold">#{idx + 1}</span>
                            {weekday && <span className="text-[#a1a1a1] font-normal">{weekday}</span>}
                          </span>
                          <span className="font-mono text-[11px] font-medium text-[#d4d4d4] tabular-nums">
                            {d.date ? d.date.slice(0, 5) : `D${idx + 1}`}
                          </span>
                        </div>
                      ) : (
                        <div className="inline-flex flex-col items-center gap-0.5">
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            {weekday && (
                              <span className="text-[10px] font-semibold px-1 py-0 rounded bg-zinc-200/80 dark:bg-slate-800 text-zinc-700 dark:text-slate-200">
                                {weekday}
                              </span>
                            )}
                            <span>{d.date ? d.date.slice(0, 5) : `D${idx + 1}`}</span>
                          </span>
                          {idx > 0 && !isGlobal && (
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
                      )}
                    </th>
                  );
                })}
                {!isFocusMode && <th className="px-2 py-2 text-center">ด่วน</th>}
                <th className={`sticky-col-right ${isFocusMode ? "px-2 py-1.5 w-[52px] bg-[#0a0a0a] border-l border-[#262626]" : "px-3 py-2 border-l bg-zinc-50 dark:bg-slate-900 border-zinc-200 dark:border-slate-700"} text-right`}>รวม</th>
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
                    ? 'bg-[#161616]'
                    : rowIdx % 2 === 1
                      ? 'bg-[#050505]'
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
                          ? 'bg-[#161616] ring-1 ring-inset ring-white/80'
                          : rowIdx % 2 === 1
                            ? 'bg-[#050505]'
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
                    <td className={`sticky-col-1 px-1.5 ${isFocusMode ? 'py-1.5 font-mono text-[11px]' : 'py-1 text-[11px]'} text-center tabular-nums ${stickyBg} ${isFocusMode ? (total > 0 ? 'text-white font-semibold shadow-[inset_2px_0_0_#ffffff]' : 'text-[#8a8a8a]') : isActiveRow ? 'text-teal-700 dark:text-teal-300 font-semibold' : 'text-zinc-500 dark:text-slate-300'}`}>
                      {it.l}
                    </td>
                    <td className={`sticky-col-2 px-2.5 ${isFocusMode ? 'py-1.5 px-2.5 min-w-[220px] max-w-[300px]' : 'py-1 min-w-[200px]'} ${stickyBg}`}>
                      {isFocusMode ? (
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono text-[11px] text-[#8a8a8a] w-[66px] shrink-0 tabular-nums">{it.c}</span>
                          <span className={`text-[12.5px] truncate ${total > 0 ? 'font-semibold text-white' : 'font-normal text-[#e5e5e5]'}`} title={it.d}>{it.d}</span>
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
                      <td className={`px-2 ${isFocusMode ? 'py-1.5 px-2.5 min-w-[140px] max-w-[220px]' : 'py-1 min-w-[130px]'}`}>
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
                    <td className={`${isFocusMode ? "px-2 py-1.5 text-[11px] font-mono text-[#a1a1a1]" : "px-2 py-2 text-xs text-zinc-500"} text-right tabular-nums`}>{it.m}</td>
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
                        <td key={colIdx} className={`${isFocusMode ? "p-0" : "px-1 py-1"} text-center`}>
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
                    <td className={`sticky-col-right ${isFocusMode ? "px-2.5 py-1.5 text-xs font-mono" : "px-3 py-2"} text-right tabular-nums font-bold border-l ${isFocusMode ? "border-[#262626]" : "border-zinc-200 dark:border-slate-700"} ${stickyBg} ${isFocusMode ? (total > 0 ? 'text-white' : 'text-[#525252]') : (total > 0 ? 'text-teal-700 dark:text-teal-400' : 'text-zinc-400 dark:text-slate-400')}`}>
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
                <td className={`sticky-col-2 px-2.5 ${isFocusMode ? 'bg-[#0a0a0a] px-2.5 py-2 text-[#a1a1a1] font-medium' : 'bg-teal-50 dark:bg-[#13202a] py-2'}`}>รวมตามตัวกรอง ({filteredEntries.length} รายการ)</td>
                {effShowGroup && <td className={isFocusMode ? 'bg-[#0a0a0a]' : 'bg-teal-50 dark:bg-[#13202a]'} />}
                {effShowNote && <td className={isFocusMode ? 'bg-[#0a0a0a]' : 'bg-teal-50 dark:bg-[#13202a]'} />}
                <td className={isFocusMode ? 'bg-[#0a0a0a]' : 'bg-teal-50 dark:bg-[#13202a]'} />
                {footerTotals.byDay.map((v, idx) => (
                  <td key={idx} className={`text-right tabular-nums ${isFocusMode ? 'bg-[#0a0a0a] px-2.5 py-2 font-mono text-[#ededed]' : 'bg-teal-50 dark:bg-[#13202a] px-2 py-2.5 text-teal-900 dark:text-teal-100'}`}>{v.toLocaleString()}</td>
                ))}
                {!isFocusMode && <td className="bg-teal-50 dark:bg-[#13202a]" />}
                <td className={`sticky-col-right text-right tabular-nums border-l font-bold ${
                  isFocusMode
                    ? '!bg-white !text-black border-white px-2.5 py-2 text-xs font-mono'
                    : 'px-3 bg-teal-100 dark:bg-teal-950 border-teal-200 dark:border-teal-800 text-teal-900 dark:text-teal-300 py-2.5 text-sm'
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
