import { Copy } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { QuantityPatch } from '../../application/setQuantities';
import type { CommandFilterPayload, CommandPreviewTarget } from '../../components/CommandDialog';
import { MatrixCardGrid } from '../../components/matrix/MatrixCardGrid';
import { MatrixToolbar } from '../../components/matrix/MatrixToolbar';
import { TerminalOpenMatrix } from '../../components/matrix/TerminalOpenMatrix';
import { getThaiWeekdayShort } from '../../domain/dateLabel';
import { codeToDigit, isStepDownEvent, isStepUpEvent, modKeyLabel } from '../../domain/keyboard';
import type { OrderItem, OrderTemplate } from '../../types/order';
import { itemHasInvalidMult, itemTotal, sortTemplates } from '../../utils/orderMath';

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

export function GuiMatrixView({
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
      {!isFocusMode && (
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
      <div className={`flex-1 min-h-[260px] flex flex-col overflow-hidden ${isFocusMode ? "terminal-mouse-lock bg-[#000000]" : "bg-[#ffffff] -mx-3 sm:-mx-4"}`}>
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
            <thead className={`sticky top-0 z-[25] ${isFocusMode ? "bg-[#0a0a0a]" : "bg-[#f4f6f8]"}`}>
              <tr className={`text-[11px] ${isFocusMode ? "bg-[#050505] text-[#737373]" : "bg-[#f7f8fa] text-[#64748b]"}`}>
                <th className={`sticky-col-1 px-1 py-1 text-center ${isFocusMode ? "bg-[#050505] w-[40px]" : "bg-[#f7f8fa] w-[44px]"}`}>#</th>
                <th className={`sticky-col-2 px-2 py-1 text-left font-normal ${isFocusMode ? "bg-[#050505] min-w-[175px]" : "bg-[#f7f8fa] min-w-[200px]"}`}>SO Number</th>
                {effShowGroup && <th className={`px-2 py-1 ${isFocusMode ? "bg-[#050505]" : "bg-[#f7f8fa]"}`} />}
                {effShowNote && <th className={`px-2 py-1 ${isFocusMode ? "bg-[#050505]" : "bg-[#f7f8fa]"}`} />}
                <th className={`px-1.5 py-1 ${isFocusMode ? "bg-[#050505]" : "bg-[#f7f8fa]"}`} />
                {headerTpl.days.map((d, idx) => (
                  <th
                    key={idx}
                    className={`${isFocusMode ? 'px-1 py-1' : 'px-1.5 py-1'} text-center transition-colors ${
                      isFocusMode ? 'bg-[#050505]' : activeCell.col === idx ? 'bg-[#eef5fb]' : 'bg-[#f7f8fa]'
                    }`}
                  >
                    {isFocusMode ? (
                      <span
                        title="SO Number is locked"
                        className="block truncate text-[11px] font-mono font-normal text-[#8a8a8a] tracking-tight tabular-nums"
                      >
                        {d.so || '—'}
                      </span>
                    ) : (
                      <span
                        title="SO Number is locked"
                        className="inline-block w-[78px] truncate text-center text-[11px] font-mono text-[#64748b] px-1 py-0.5 select-all cursor-default"
                      >
                        {d.so || '—'}
                      </span>
                    )}
                  </th>
                ))}
                {!isFocusMode && <th className="px-2 py-1.5 bg-[#f7f8fa]" />}
                <th className={`sticky-col-right px-2 py-1 ${isFocusMode ? "bg-[#050505]" : "bg-[#f7f8fa]"}`} />
              </tr>
              <tr className={`text-[11px] font-semibold ${isFocusMode ? "bg-[#0a0a0a] text-[#ededed]" : "bg-[#f4f6f8] text-[#111827]"}`}>
                <th className={`sticky-col-1 px-1 py-1.5 text-center ${isFocusMode ? "bg-[#0a0a0a] w-[40px] text-[#a1a1a1] font-mono text-[11px]" : "bg-[#f4f6f8] w-[44px] text-[#475569]"}`}>Line</th>
                <th className={`sticky-col-2 px-2 py-1.5 text-left ${isFocusMode ? "bg-[#0a0a0a] min-w-[175px]" : "bg-[#f4f6f8] min-w-[200px] text-[#111827]"}`}>SKU / Description</th>
                {effShowGroup && <th className={`px-2 py-2 text-left ${isFocusMode ? "bg-[#0a0a0a]" : "bg-[#f4f6f8] text-[#475569]"}`}>Group</th>}
                {effShowNote && <th className={`px-2 ${isFocusMode ? 'bg-[#0a0a0a] py-1.5 px-2.5 min-w-[140px]' : 'bg-[#f4f6f8] text-[#475569] py-2 min-w-[140px]'} text-left`}>Promo / Note</th>}
                <th className={`${isFocusMode ? 'bg-[#0a0a0a] px-2 py-1.5 w-[42px] text-[#a1a1a1]' : 'bg-[#f4f6f8] text-[#475569] px-2 py-2'} text-right`}>Mult</th>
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
                          : isFocusMode
                            ? 'bg-[#050505]'
                            : isActiveCol
                              ? 'bg-[#eef5fb] text-[#4495d4] border-b-2 border-[#4495d4]'
                              : 'bg-[#f4f6f8] text-[#111827]'
                      }`}
                    >
                      {isFocusMode ? (
                        <div className="flex flex-col items-center leading-tight">
                          <span className="inline-flex items-center gap-1 font-mono text-[11px]">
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
                              <span className={`text-[11px] font-semibold ${isActiveCol ? 'text-[#4495d4]' : 'text-[#64748b]'}`}>
                                {weekday}
                              </span>
                            )}
                            <span className={isActiveCol ? 'text-[#4495d4] font-semibold' : 'text-[#111827]'}>
                              {d.date ? d.date.slice(0, 5) : `D${idx + 1}`}
                            </span>
                          </span>
                          {idx > 0 && !isGlobal ? (
                            <button
                              type="button"
                              onClick={() => onCopyPrevDay(headerTpl.id, idx)}
                              title="Copy from previous day"
                              className="text-[11px] text-[#64748b] hover:text-[#4495d4] inline-flex items-center gap-0.5 font-normal transition"
                            >
                              <Copy className="w-2.5 h-2.5" /> Copy
                            </button>
                          ) : (
                            <span className="text-[11px] font-mono text-[#94a3b8] select-none">
                              {!isGlobal ? 'Day 1' : ' '}
                            </span>
                          )}
                        </div>
                      )}
                    </th>
                  );
                })}
                {!isFocusMode && <th className="px-2 py-2 text-center bg-[#f4f6f8] text-[#475569]">Quick</th>}
                <th className={`sticky-col-right border-l ${isFocusMode ? "bg-[#0a0a0a] border-[#262626] px-2 py-1.5 w-[52px]" : "bg-[#f4f6f8] border-[#e5e5e5] text-[#111827] px-3 py-2"} text-right`}>Total</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isFocusMode ? "divide-[#1a1a1a]" : "divide-[#e5e5e5]"}`}>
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
                    ? 'bg-[#eef5fb]'
                    : isActiveRow
                      ? 'bg-[#f5f9fd]'
                      : bad
                        ? 'bg-[#de5833]/5'
                        : 'bg-[#ffffff]';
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
                          ? 'bg-[#eef5fb] ring-1 ring-inset ring-[#4495d4]'
                          : isActiveRow
                            ? 'bg-[#f5f9fd]'
                            : bad
                              ? 'bg-[#de5833]/5'
                              : 'bg-[#ffffff] hover:bg-[#f7f8fa]'
                    }`}
                  >
                    <td className={`sticky-col-1 px-1.5 ${isFocusMode ? 'py-1 font-mono text-[11px]' : 'py-1 text-[11px]'} text-center tabular-nums ${stickyBg} ${isFocusMode ? (isCmdTargetRow ? 'text-white font-bold shadow-[inset_3px_0_0_#ffffff]' : total > 0 ? 'text-white font-semibold shadow-[inset_2px_0_0_#ffffff]' : 'text-[#8a8a8a]') : isActiveRow ? 'text-[#4495d4] font-semibold' : 'text-[#64748b]'}`}>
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
                              <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[#eef5fb] text-[#4495d4]">
                                {tpl.id}
                              </span>
                            )}
                            <span className="font-mono text-[11px] text-[#64748b]">{it.c}</span>
                          </div>
                          <div className="text-xs font-medium text-[#111827] leading-snug">{it.d}</div>
                        </>
                      )}
                    </td>
                    {effShowGroup && <td className="px-2 py-1 text-xs text-[#64748b] whitespace-nowrap">{it.g}</td>}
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
                            {it.p && <div className="text-[11px] inline-block px-2 py-0.5 rounded-full bg-[#e37151]/15 text-[#111827] font-medium truncate max-w-[160px]" title={it.p}>{it.p}</div>}
                            <div className="text-[11px] text-[#64748b] truncate max-w-[160px]" title={it.n || ''}>
                              {it.n || (it.p ? '' : '—')}
                            </div>
                          </>
                        )}
                      </td>
                    )}
                    <td className={`${isFocusMode ? "px-2 py-1 text-[11px] font-mono text-[#a1a1a1]" : "px-2 py-1 text-xs text-[#475569]"} text-right tabular-nums`}>{it.m}</td>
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
                                ? '!bg-[#4495d4] !text-[#ffffff]'
                                : isCmdTargetCell
                                  ? 'ring-2 ring-[#4495d4]'
                                  : ''
                            }`}
                          />
                        </td>
                      );
                    })}
                    {!isFocusMode && (
                      <td className="px-2 py-1 text-center whitespace-nowrap">
                        <button type="button" onClick={() => onFillRowWeek(tpl.id, it.c)} title="Fill day-1 qty across week" className="text-[11px] px-1.5 py-0.5 rounded text-[#64748b] hover:text-[#5b9e4d] hover:bg-[#5b9e4d]/10 font-medium transition mr-0.5">
                          Fill All
                        </button>
                        <button type="button" onClick={() => onClearRow(tpl.id, it.c)} title="Clear this row" className="text-[11px] px-1.5 py-0.5 rounded text-[#64748b] hover:text-[#de5833] hover:bg-[#de5833]/10 font-medium transition">
                          ×
                        </button>
                      </td>
                    )}
                    <td className={`sticky-col-right ${isFocusMode ? "px-2.5 py-1 text-xs font-mono" : "px-3 py-1"} text-right tabular-nums font-bold border-l ${isFocusMode ? "border-[#262626]" : "border-[#e5e5e5]"} ${stickyBg} ${isFocusMode ? (total > 0 ? 'text-white' : 'text-[#333333]') : (total > 0 ? 'text-[#111827]' : 'text-[#111827]/40')}`}>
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
                : 'bg-[#ffffff] text-[#111827] border-[#e5e5e5]'
            }`}>
              <tr>
                <td className={`sticky-col-1 px-2 ${isFocusMode ? 'bg-[#0a0a0a] py-1.5' : '!bg-[#e5e5e5]/30 py-2.5'}`} />
                <td className={`sticky-col-2 px-2.5 ${isFocusMode ? 'bg-[#0a0a0a] px-2.5 py-2 text-[#a1a1a1] font-medium' : '!bg-[#e5e5e5]/30 py-2 text-[#111827] font-semibold'}`}>Filtered Total ({filteredEntries.length} items)</td>
                {effShowGroup && <td className={isFocusMode ? 'bg-[#0a0a0a]' : 'bg-[#e5e5e5]/30'} />}
                {effShowNote && <td className={isFocusMode ? 'bg-[#0a0a0a]' : 'bg-[#e5e5e5]/30'} />}
                <td className={isFocusMode ? 'bg-[#0a0a0a]' : 'bg-[#e5e5e5]/30'} />
                {footerTotals.byDay.map((v, idx) => (
                  <td key={idx} className={`text-right tabular-nums ${isFocusMode ? 'bg-[#0a0a0a] px-2.5 py-2 font-mono text-[#ededed]' : 'bg-[#e5e5e5]/30 px-2 py-2 text-[#111827] font-mono font-semibold'}`}>{v.toLocaleString()}</td>
                ))}
                {!isFocusMode && <td className="bg-[#e5e5e5]/30" />}
                <td className={`sticky-col-right text-right tabular-nums border-l font-bold font-mono ${
                  isFocusMode
                    ? footerTotals.grand > 0
                      ? '!bg-white !text-black border-white px-2.5 py-2 text-xs'
                      : '!bg-[#0a0a0a] !text-[#737373] border-[#262626] px-2.5 py-2 text-xs'
                    : footerTotals.grand > 0
                      ? 'px-3 bg-[#e5e5e5]/30 border-[#e5e5e5] py-2 text-sm'
                      : 'px-3 bg-[#e5e5e5]/30 border-[#e5e5e5] py-2 text-sm'
                }`}>
                  {isFocusMode ? (
                    footerTotals.grand.toLocaleString()
                  ) : (
                    <span className={`inline-flex items-center px-3 py-0.5 rounded-full text-xs font-bold tabular-nums ${footerTotals.grand > 0 ? 'bg-[#5b9e4d] text-[#111827]' : 'bg-[#ffffff] border border-[#e5e5e5] text-[#111827]/60'}`}>
                      {footerTotals.grand.toLocaleString()}
                    </span>
                  )}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
        )}

      </div>
      {!isFocusMode && (
        <footer aria-label="Order bottom panel" className="h-11 border-t border-[#e5e5e5] bg-[#ffffff] -mx-3 sm:-mx-4 px-4 flex items-center justify-between gap-4 shrink-0 text-[11px]">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full border border-[#e5e5e5] bg-[#ffffff] font-semibold text-[#111827]">D365FO Qty Lock</span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full border border-[#e5e5e5] bg-[#ffffff] text-[#111827]/75 tabular-nums">{activeTemplate.days.length} days</span>
          </div>
          <div className="flex items-center gap-2 font-mono">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full border border-[#e5e5e5] bg-[#ffffff] text-[#111827]">Tab Next</span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full border border-[#e5e5e5] bg-[#ffffff] text-[#111827]">Enter Down</span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full border border-[#e5e5e5] bg-[#ffffff] text-[#111827]">/ Search</span>
          </div>
        </footer>
      )}
    </div>
  );
}
