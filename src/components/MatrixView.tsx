import { Copy } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { QuantityPatch } from '../application/setQuantities';
import type { CommandFilterPayload, CommandPreviewTarget } from './CommandDialog';
import { MatrixCardGrid } from './matrix/MatrixCardGrid';
import { MatrixToolbar } from './matrix/MatrixToolbar';
import { OrderTerminalBar } from './matrix/OrderTerminalBar';
import { TerminalOpenMatrix } from './matrix/TerminalOpenMatrix';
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
}: MatrixViewProps) {
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('');
  const [onlyOrdered, setOnlyOrdered] = useState(false);
  const [onlyInvalid, setOnlyInvalid] = useState(false);
  const [globalSearch, setGlobalSearch] = useState(false);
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
        if (groupFilter) {
          const gf = groupFilter.trim().toUpperCase();
          const itemGrp = (it.g || '').trim().toUpperCase();
          if (gf.length === 2 ? !itemGrp.startsWith(gf) : it.g !== groupFilter) return;
        }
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

  const slice = filteredEntries;

  useEffect(() => {
    setActiveCell({ row: 0, col: 0 });
    cellUndoRecordedRef.current = null;
  }, [activeTemplate.id]);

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
      if (externalFilter.group !== undefined) setGroupFilter(externalFilter.group);
      if (externalFilter.onlyOrdered !== undefined) setOnlyOrdered(externalFilter.onlyOrdered);
      if (externalFilter.onlyInvalid !== undefined) setOnlyInvalid(externalFilter.onlyInvalid);
    }
  }, [externalFilter]);

  // Table Live Sync & g <line> jump: smooth-scroll directly to targeted SKU (all rows visible)
  useEffect(() => {
    const targetSku = cmdPreview?.primarySku || externalJumpSku?.sku;
    if (!targetSku) return;
    requestAnimationFrame(() => {
      const rowEl = document.querySelector<HTMLElement>(`[data-sku="${CSS.escape(targetSku)}"]`);
      rowEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }, [cmdPreview?.primarySku, externalJumpSku, filteredEntries, activeTemplate.id]);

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
        toastMessage: `Filled ${currentVal.toLocaleString()} across all days for ${it.c}.`,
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
        />
      ) : (
        <MatrixToolbar
          sortedTemplates={sortedTemplates}
          activeTemplate={activeTemplate}
          onSelectTemplate={(id) => {
            onSelectTemplate(id);
            setGroupFilter('');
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
                  }}
          groupFilter={groupFilter}
          groups={groups}
          onGroupFilterChange={(val) => {
            setGroupFilter(val);
                  }}
          onlyOrdered={onlyOrdered}
          onOnlyOrderedChange={(checked) => {
            setOnlyOrdered(checked);
                  }}
          onlyInvalid={onlyInvalid}
          onOnlyInvalidChange={(checked) => {
            setOnlyInvalid(checked);
                  }}
          invalidCount={invalidCount}
          globalSearch={globalSearch}
          onGlobalSearchChange={(checked) => {
            setGlobalSearch(checked);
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

      {/* Open Borderless View (Terminal Mode) / Grid Table (Graphic Mode) */}
      <div className={`flex-1 min-h-[260px] flex flex-col overflow-hidden ${isFocusMode ? "terminal-mouse-lock bg-[#000000]" : "bg-[#000000] -mx-3 sm:-mx-4"}`}>
        {isFocusMode ? (
          <TerminalOpenMatrix
            headerTpl={headerTpl}
            entries={slice}
            activeTemplateId={activeTemplate.id}
            cmdPreviewSkuSet={cmdPreviewSkuSet}
            cmdPreviewDaySet={cmdPreviewDaySet}
            cmdPreviewQuery={cmdPreview?.query || ''}
            cmdPreviewValues={cmdPreview?.previewValues || {}}
            cmdFlashSet={cmdFlashSet}
            footerByDay={footerTotals.byDay}
            footerGrand={footerTotals.grand}
          />
        ) : viewMode === 'cards' ? (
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
          <table className={`order-matrix-table w-full text-sm ${isFocusMode ? "terminal-grid-table table-auto" : "min-w-[960px]"}`}>
            <thead className="sticky top-0 z-[25] bg-[#0a0a0a]">
              <tr className={`${isFocusMode ? "text-[10px] bg-[#050505] text-[#737373]" : "text-[11px] bg-[#050505] text-[#8a8a8a]"}`}>
                <th className={`sticky-col-1 px-1 py-1 text-center bg-[#050505] ${isFocusMode ? "w-[40px]" : "w-[44px]"}`}>#</th>
                <th className={`sticky-col-2 px-2 py-1 text-left font-normal bg-[#050505] ${isFocusMode ? "min-w-[175px]" : "min-w-[200px]"}`}>SO Number</th>
                {effShowGroup && <th className="px-2 py-1 bg-[#050505]" />}
                {effShowNote && <th className="px-2 py-1 bg-[#050505]" />}
                <th className="px-1.5 py-1 bg-[#050505]" />
                {headerTpl.days.map((d, idx) => (
                  <th
                    key={idx}
                    className={`${isFocusMode ? 'px-1 py-1' : 'px-1.5 py-1'} text-center transition-colors ${
                      !isFocusMode && activeCell.col === idx ? 'bg-[#171717]' : 'bg-[#050505]'
                    }`}
                  >
                    {isFocusMode ? (
                      <span
                        title="SO Number is locked"
                        className="block truncate text-[9.5px] font-mono font-normal text-[#8a8a8a] tracking-tight tabular-nums"
                      >
                        {d.so || '—'}
                      </span>
                    ) : (
                      <span
                        title="SO Number is locked"
                        className="inline-block w-[78px] truncate text-center text-[10px] font-mono text-[#737373] px-1 py-0.5 select-all cursor-default"
                      >
                        {d.so || '—'}
                      </span>
                    )}
                  </th>
                ))}
                {!isFocusMode && <th className="px-2 py-1.5 bg-[#050505]" />}
                <th className="sticky-col-right px-2 py-1 bg-[#050505]" />
              </tr>
              <tr className="text-[11px] font-semibold bg-[#0a0a0a] text-[#ededed]">
                <th className={`sticky-col-1 px-1 py-1.5 text-center bg-[#0a0a0a] ${isFocusMode ? "w-[40px] text-[#a1a1a1] font-mono text-[10px]" : "w-[44px]"}`}>Line</th>
                <th className={`sticky-col-2 px-2 py-1.5 text-left bg-[#0a0a0a] ${isFocusMode ? "min-w-[175px]" : "min-w-[200px]"}`}>SKU / Description</th>
                {effShowGroup && <th className="px-2 py-2 text-left bg-[#0a0a0a]">Group</th>}
                {effShowNote && <th className={`px-2 bg-[#0a0a0a] ${isFocusMode ? 'py-1.5 px-2.5 min-w-[140px]' : 'py-2 min-w-[140px]'} text-left`}>Promo / Note</th>}
                <th className={`bg-[#0a0a0a] ${isFocusMode ? 'px-2 py-1.5 w-[42px] text-[#a1a1a1]' : 'px-2 py-2'} text-right`}>Mult</th>
                {headerTpl.days.map((d, idx) => {
                  const isActiveCol = !isFocusMode && activeCell.col === idx;
                  const isCmdCol = isFocusMode && cmdPreviewDaySet.has(idx);
                  const weekday = getThaiWeekdayShort(d.date);
                  return (
                    <th
                      key={idx}
                      className={`${isFocusMode ? 'px-1 py-1 w-[62px]' : 'px-1.5 py-1'} text-center whitespace-nowrap transition-colors ${
                        isCmdCol
                          ? 'bg-white text-black'
                          : isActiveCol
                            ? 'bg-[#0b1812] text-emerald-300 border-b-2 border-emerald-500/70'
                            : 'bg-[#0a0a0a]'
                      }`}
                    >
                      {isFocusMode ? (
                        <div className="flex flex-col items-center leading-tight">
                          <span className="inline-flex items-center gap-1 font-mono text-[10px]">
                            <span className={`font-bold ${isCmdCol ? 'text-black' : 'text-white'}`}>#{idx + 1}</span>
                            {weekday && <span className={`font-normal ${isCmdCol ? 'text-black/75' : 'text-[#a1a1a1]'}`}>{weekday}</span>}
                          </span>
                          <span className={`font-mono text-[11px] font-medium tabular-nums ${isCmdCol ? 'text-black' : 'text-[#d4d4d4]'}`}>
                            {d.date ? d.date.slice(0, 5) : `D${idx + 1}`}
                          </span>
                        </div>
                      ) : (
                        <div className="inline-flex flex-col items-center justify-center gap-0.5">
                          <span className="inline-flex items-center gap-1 tabular-nums font-mono text-[11px]">
                            {weekday && (
                              <span className={`text-[10px] font-semibold ${isActiveCol ? 'text-emerald-400' : 'text-[#8a8a8a]'}`}>
                                {weekday}
                              </span>
                            )}
                            <span className={isActiveCol ? 'text-white font-semibold' : 'text-[#ededed]'}>
                              {d.date ? d.date.slice(0, 5) : `D${idx + 1}`}
                            </span>
                          </span>
                          {idx > 0 && !isGlobal ? (
                            <button
                              type="button"
                              onClick={() => onCopyPrevDay(headerTpl.id, idx)}
                              title="Copy from previous day"
                              className="text-[10px] text-[#6b6b73] hover:text-emerald-400 inline-flex items-center gap-0.5 font-normal transition"
                            >
                              <Copy className="w-2.5 h-2.5" /> Copy
                            </button>
                          ) : (
                            <span className="text-[10px] font-mono text-[#4a4a52] select-none">
                              {!isGlobal ? 'Day 1' : ' '}
                            </span>
                          )}
                        </div>
                      )}
                    </th>
                  );
                })}
                {!isFocusMode && <th className="px-2 py-2 text-center bg-[#0a0a0a]">Quick</th>}
                <th className={`sticky-col-right bg-[#0a0a0a] border-l border-[#262626] ${isFocusMode ? "px-2 py-1.5 w-[52px]" : "px-3 py-2"} text-right`}>Total</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isFocusMode ? "divide-[#1a1a1a]" : "divide-zinc-200/80 dark:divide-[#1a1a1a]"}`}>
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
                    ? 'bg-zinc-100 dark:bg-[#161616]'
                    : isActiveRow
                      ? 'bg-zinc-100/80 dark:bg-[#111111]'
                      : bad
                        ? 'bg-zinc-100 dark:bg-[#141414]'
                        : 'bg-white dark:bg-[#000000]';
                return (
                  <tr
                    key={`${tpl.id}-${it.c}`}
                    data-sku={it.c}
                    className={`transition-colors ${
                      isFocusMode
                        ? isCmdTargetRow
                          ? 'bg-[#141414]'
                          : rowIdx % 2 === 1
                            ? 'bg-[#050505]'
                            : 'bg-[#000000]'
                        : isCmdTargetRow
                          ? 'bg-zinc-100 dark:bg-[#161616] ring-1 ring-inset ring-zinc-900/50 dark:ring-white/70'
                          : isActiveRow
                            ? 'bg-zinc-100/80 dark:bg-[#111111]'
                            : bad
                              ? 'bg-zinc-100 dark:bg-[#141414]'
                              : 'bg-white dark:bg-[#000000] hover:bg-zinc-50 dark:hover:bg-[#0a0a0a]'
                    }`}
                  >
                    <td className={`sticky-col-1 px-1.5 ${isFocusMode ? 'py-1 font-mono text-[11px]' : 'py-1 text-[11px]'} text-center tabular-nums ${stickyBg} ${isFocusMode ? (isCmdTargetRow ? 'text-white font-bold shadow-[inset_3px_0_0_#ffffff]' : total > 0 ? 'text-white font-semibold shadow-[inset_2px_0_0_#ffffff]' : 'text-[#8a8a8a]') : isActiveRow ? 'text-zinc-900 dark:text-white font-semibold' : 'text-zinc-500 dark:text-zinc-300'}`}>
                      {it.l}
                    </td>
                    <td className={`sticky-col-2 px-2.5 ${isFocusMode ? 'py-1 px-2.5 min-w-[220px] max-w-[300px]' : 'py-1 min-w-[200px]'} ${stickyBg}`}>
                      {isFocusMode ? (
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono text-[11px] text-[#8a8a8a] w-[66px] shrink-0 tabular-nums">{it.c}</span>
                          <span className={`text-[12.5px] truncate ${total > 0 ? 'font-semibold text-white' : 'font-normal text-[#e5e5e5]'}`} title={it.d}>{it.d}</span>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-1.5">
                            {isGlobal && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-[#262626] text-zinc-900 dark:text-white">
                                {tpl.id}
                              </span>
                            )}
                            <span className="font-mono text-[11px] text-zinc-500 dark:text-[#a1a1a1]">{it.c}</span>
                          </div>
                          <div className="text-xs font-medium text-zinc-800 dark:text-zinc-100 leading-snug">{it.d}</div>
                        </>
                      )}
                    </td>
                    {effShowGroup && <td className="px-2 py-1 text-xs text-zinc-500 dark:text-[#a1a1a1] whitespace-nowrap">{it.g}</td>}
                    {effShowNote && (
                      <td className={`px-2 ${isFocusMode ? 'py-1 px-2.5 min-w-[140px] max-w-[220px]' : 'py-1 min-w-[130px]'}`}>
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
                            <div className="text-[11px] text-zinc-500 dark:text-[#a1a1a1] truncate max-w-[160px]" title={it.n || ''}>
                              {it.n || (it.p ? '' : '—')}
                            </div>
                          </>
                        )}
                      </td>
                    )}
                    <td className={`${isFocusMode ? "px-2 py-1 text-[11px] font-mono text-[#a1a1a1]" : "px-2 py-1 text-xs text-zinc-500"} text-right tabular-nums`}>{it.m}</td>
                    {headerTpl.days.map((_, colIdx) => {
                      if (colIdx >= tpl.days.length) {
                        return <td key={colIdx} className="px-1.5 py-2 text-center text-zinc-300">—</td>;
                      }
                      const v = Number(it.q[colIdx]) || 0;
                      const cellBad = v > 0 && it.m > 1 && v % it.m !== 0;
                      const isRovingTarget = activeCell.row === rowIdx && activeCell.col === colIdx;
                      const cellKey = `${tpl.id}-${it.c}-${colIdx}`;
                      const isCmdCol = isFocusMode && cmdPreviewDaySet.has(colIdx);
                      const isCmdTargetCell = isCmdTargetRow && cmdPreviewDaySet.has(colIdx);
                      const isCmdFlashCell = cmdFlashSet.has(cellKey);
                      if (isFocusMode) {
                        return (
                          <td key={colIdx} className="p-0 text-center">
                            <div
                              className={`matrix-cell ${
                                isCmdFlashCell
                                  ? `terminal-flash-cell font-bold ${v === 0 ? 'justify-center' : ''}`
                                  : isCmdTargetCell
                                    ? `terminal-target-cell font-bold ${v === 0 ? '!justify-center' : ''}`
                                    : cellBad
                                      ? 'matrix-cell-invalid'
                                      : v > 0
                                        ? 'matrix-cell-val'
                                        : isCmdCol
                                          ? 'matrix-cell-zero matrix-cell-col-active'
                                          : 'matrix-cell-zero'
                              }`}
                            >
                              {v === 0 ? '·' : v.toLocaleString()}
                            </div>
                          </td>
                        );
                      }
                      return (
                        <td key={colIdx} className="px-1 py-1 text-center">
                          <input
                            data-cell={`${rowIdx}-${colIdx}`}
                            tabIndex={isRovingTarget ? 0 : -1}
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            autoComplete="off"
                            value={v === 0 ? '' : String(v)}
                            placeholder="·"
                            onFocus={(e) => {
                              setActiveCell({ row: rowIdx, col: colIdx });
                              cellUndoRecordedRef.current = null;
                              e.currentTarget.select();
                            }}
                            onKeyDown={(e) => handleCellKeyDown(e, rowIdx, colIdx, tpl, it, v)}
                            onChange={(e) => commitSingleCellEdit(tpl.id, it.c, colIdx, sanitizeDigits(e.target.value), cellKey)}
                            className={`qty-input transition-all duration-300 ${cellBad ? 'invalid-mult' : v > 0 ? 'has-value' : ''} ${
                              isCmdFlashCell
                                ? '!bg-zinc-900 !text-white dark:!bg-white dark:!text-black'
                                : isCmdTargetCell
                                  ? 'ring-2 ring-zinc-900 dark:ring-white'
                                  : ''
                            }`}
                          />
                        </td>
                      );
                    })}
                    {!isFocusMode && (
                      <td className="px-2 py-1 text-center whitespace-nowrap">
                        <button type="button" onClick={() => onFillRowWeek(tpl.id, it.c)} title="Fill day-1 qty across week" className="text-[11px] px-1.5 py-0.5 rounded text-[#737373] hover:text-emerald-300 hover:bg-emerald-500/10 transition mr-0.5">
                          Fill All
                        </button>
                        <button type="button" onClick={() => onClearRow(tpl.id, it.c)} title="Clear this row" className="text-[11px] px-1.5 py-0.5 rounded text-[#737373] hover:text-rose-400 hover:bg-rose-500/10 transition">
                          ×
                        </button>
                      </td>
                    )}
                    <td className={`sticky-col-right ${isFocusMode ? "px-2.5 py-1 text-xs font-mono" : "px-3 py-1"} text-right tabular-nums font-bold border-l ${isFocusMode ? "border-[#262626]" : "border-zinc-200 dark:border-[#262626]"} ${stickyBg} ${isFocusMode ? (total > 0 ? 'text-white' : 'text-[#333333]') : (total > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-zinc-400 dark:text-[#525252]')}`}>
                      {isFocusMode && total === 0 ? '·' : total.toLocaleString()}
                    </td>
                  </tr>
                );
              })}
              {slice.length === 0 && (
                <tr>
                  <td colSpan={(isFocusMode ? 5 : 6) + headerTpl.days.length + (effShowGroup ? 1 : 0) + (effShowNote ? 1 : 0)} className="px-4 py-12 text-center text-sm text-zinc-400">
                    No items match your search filter.
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot className={`sticky bottom-0 z-10 border-t-2 text-xs font-semibold ${
              isFocusMode
                ? 'bg-[#0a0a0a] text-white border-[#262626]'
                : 'bg-zinc-100 dark:bg-[#0a0a0a] text-zinc-900 dark:text-white border-zinc-300 dark:border-[#262626]'
            }`}>
              <tr>
                <td className={`sticky-col-1 px-2 ${isFocusMode ? 'bg-[#0a0a0a] py-1.5' : 'bg-zinc-100 dark:bg-[#0a0a0a] py-2.5'}`} />
                <td className={`sticky-col-2 px-2.5 ${isFocusMode ? 'bg-[#0a0a0a] px-2.5 py-2 text-[#a1a1a1] font-medium' : 'bg-zinc-100 dark:bg-[#0a0a0a] py-2'}`}>Filtered Total ({filteredEntries.length} items)</td>
                {effShowGroup && <td className={isFocusMode ? 'bg-[#0a0a0a]' : 'bg-zinc-100 dark:bg-[#0a0a0a]'} />}
                {effShowNote && <td className={isFocusMode ? 'bg-[#0a0a0a]' : 'bg-zinc-100 dark:bg-[#0a0a0a]'} />}
                <td className={isFocusMode ? 'bg-[#0a0a0a]' : 'bg-zinc-100 dark:bg-[#0a0a0a]'} />
                {footerTotals.byDay.map((v, idx) => (
                  <td key={idx} className={`text-right tabular-nums ${isFocusMode ? 'bg-[#0a0a0a] px-2.5 py-2 font-mono text-[#ededed]' : 'bg-zinc-100 dark:bg-[#0a0a0a] px-2 py-1.5 text-zinc-900 dark:text-[#ededed] font-mono'}`}>{v.toLocaleString()}</td>
                ))}
                {!isFocusMode && <td className="bg-zinc-100 dark:bg-[#0a0a0a]" />}
                <td className={`sticky-col-right text-right tabular-nums border-l font-bold font-mono ${
                  isFocusMode
                    ? footerTotals.grand > 0
                      ? '!bg-white !text-black border-white px-2.5 py-2 text-xs'
                      : '!bg-[#0a0a0a] !text-[#737373] border-[#262626] px-2.5 py-2 text-xs'
                    : footerTotals.grand > 0
                      ? 'px-3 !bg-emerald-500 !text-black border-emerald-500 py-2.5 text-sm'
                      : 'px-3 !bg-[#0a0a0a] !text-[#737373] border-[#262626] py-2.5 text-sm'
                }`}>
                  {footerTotals.grand.toLocaleString()}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
        )}

      </div>
    </div>
  );
}
