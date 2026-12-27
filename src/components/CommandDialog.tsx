import { useEffect, useMemo, useRef, useState } from 'react';
import {
  getCommandSuggestions,
  parseCommand,
  parseDaySelector,
  type ApplyOperation,
} from '../domain/commandParser';
import { codeToCrypticChar, modKeyLabel } from '../domain/keyboard';
import { sortTemplates } from '../utils/orderMath';
import type { OrderItem, OrderTemplate } from '../types/order';

export interface CommandPreviewTarget {
  skuCodes: string[];
  primarySku: string | null;
  dayIndices: number[];
  query?: string;
  previewValues?: Record<string, number>;
}

export interface CommandFilterPayload {
  search?: string;
  group?: string;
  onlyOrdered?: boolean;
  onlyInvalid?: boolean;
  reset?: boolean;
  label: string;
}

interface CommandDialogProps {
  open: boolean;
  template: OrderTemplate | null;
  templates: OrderTemplate[];
  exportMode?: boolean;
  onClose: () => void;
  onApplyOperations: (operations: ApplyOperation[]) => void;
  onTriggerExport: () => void;
  onNavigateTab?: (tab: 'matrix' | 'export') => void;
  onExportSeparate?: () => void;
  onExportZip?: () => void;
  onClearAll?: () => void;
  onExitApp?: () => void;
  onImportFiles?: () => void;
  onSwitchToGraphic?: () => void;
  onSwitchTemplate: (target: 'next' | 'prev' | 'id', templateId?: string) => void;
  onApplyFilter: (filter: CommandFilterPayload) => void;
  onJumpLine?: (item: OrderItem) => void;
  onPageNav?: (direction: 'next' | 'prev') => void;
  onUndo: () => void;
  onRedo: () => void;
  onAutoRound: () => void;
  onPreviewChange?: (preview: CommandPreviewTarget | null) => void;
  cheatsheetOpen?: boolean;
  onCloseCheatsheetRail?: () => void;
  onToggleCheatsheetRail?: () => void;
  modalOpen?: boolean;
  activeModule?: 'OR' | 'REF' | 'PR' | 'PA' | 'HI';
  onModuleCommand?: (raw: string) => string | void;
  onOpenPresets?: () => void;
  onOpenPar?: () => void;
  onOpenHistory?: () => void;
  onRecordCommand?: (entry: { raw: string; summary: string }) => void;
}

const ERROR_PART_LABELS: Record<'syntax' | 'product' | 'qty' | 'days', string> = {
  syntax: 'SYNTAX',
  product: 'SKU/LINE',
  qty: 'QTY',
  days: 'DAYS',
};

const MAX_CMD_HISTORY = 25;

export function CommandDialog({
  open,
  template,
  templates,
  exportMode = false,
  onClose,
  onApplyOperations,
  onTriggerExport,
  onNavigateTab,
  onExportSeparate,
  onExportZip,
  onClearAll,
  onExitApp,
  onImportFiles,
  onSwitchToGraphic,
  onSwitchTemplate,
  onApplyFilter,
  onJumpLine,
  onPageNav,
  onUndo,
  onRedo,
  onAutoRound,
  onPreviewChange,
  cheatsheetOpen = false,
  onCloseCheatsheetRail,
  onToggleCheatsheetRail,
  modalOpen = false,
  activeModule = 'OR',
  onModuleCommand,
  onOpenPresets,
  onOpenPar,
  onOpenHistory,
  onRecordCommand,
}: CommandDialogProps) {
  const [input, setInput] = useState('');
  const [selectedSku, setSelectedSku] = useState<string | undefined>(undefined);
  const [ambiguousIdx, setAmbiguousIdx] = useState(0);
  const [suggestionIdx, setSuggestionIdx] = useState(0);
  const [showHelp, setShowHelp] = useState(false);
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const [lastExecuted, setLastExecuted] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);
  const ambiguousRefs = useRef<(HTMLDivElement | null)[]>([]);
  const suggestionRefs = useRef<(HTMLDivElement | null)[]>([]);
  const liveSearchActiveRef = useRef(false);
  const keepLiveSearchOnClearRef = useRef(false);

  // Lock focus permanently inside the Terminal Prompt while Order Mode is open
  useEffect(() => {
    if (open) {
      prevFocusRef.current = document.activeElement as HTMLElement | null;
      setInput('');
      setSelectedSku(undefined);
      setAmbiguousIdx(0);
      setSuggestionIdx(0);
      setHistoryIdx(-1);
      liveSearchActiveRef.current = false;
      keepLiveSearchOnClearRef.current = false;
      requestAnimationFrame(() => inputRef.current?.focus());

      const keepFocus = () => {
        if (modalOpen) return;
        if (document.activeElement !== inputRef.current) {
          inputRef.current?.focus();
        }
      };
      window.addEventListener('focus', keepFocus);
      return () => window.removeEventListener('focus', keepFocus);
    } else {
      setShowHelp(false);
      onPreviewChange?.(null);
      if (prevFocusRef.current) {
        const el = prevFocusRef.current;
        prevFocusRef.current = null;
        requestAnimationFrame(() => {
          if (document.contains(el)) el.focus();
        });
      }
    }
  }, [open, onPreviewChange]);

  const parsed = useMemo(
    () => parseCommand(input, template, selectedSku, templates),
    [input, template, selectedSku, templates],
  );

  const suggestions = useMemo(() => {
    if (!open || !template) return [];
    if (
      parsed.kind === 'apply' ||
      parsed.kind === 'ambiguous' ||
      parsed.kind === 'navOrder' ||
      parsed.kind === 'navExport' ||
      parsed.kind === 'exportSeparate' ||
      parsed.kind === 'exportZip' ||
      parsed.kind === 'clearAll' ||
      parsed.kind === 'exitApp' ||
      parsed.kind === 'help' ||
      parsed.kind === 'openPresets' ||
      parsed.kind === 'openPar' ||
      parsed.kind === 'openHistory' ||
      parsed.kind === 'undo' ||
      parsed.kind === 'redo' ||
      parsed.kind === 'autoRound' ||
      parsed.kind === 'switchTemplate' ||
      parsed.kind === 'filter' ||
      parsed.kind === 'jumpLine' ||
      parsed.kind === 'pageNav'
    ) {
      return [];
    }
    // A single letter is usually the start of a command (OR, EP): don't pop suggestions yet
    if (/^[A-Z]$/i.test(input.trim())) return [];
    return getCommandSuggestions(input, template, 6);
  }, [open, template, input, parsed.kind]);

  useEffect(() => {
    setSuggestionIdx(0);
  }, [suggestions.length, input]);

  useEffect(() => {
    if (parsed.kind === 'ambiguous') {
      ambiguousRefs.current[ambiguousIdx]?.scrollIntoView({ block: 'nearest' });
    }
  }, [parsed.kind, ambiguousIdx]);

  useEffect(() => {
    if (suggestions.length > 0) {
      suggestionRefs.current[suggestionIdx]?.scrollIntoView({ block: 'nearest' });
    }
  }, [suggestions.length, suggestionIdx]);

  // Zero-Enter Live Search: apply "SR <query>" immediately as you type
  useEffect(() => {
    if (!open) return;
    const trimmed = input.trim();
    if (/^sr\s+/i.test(trimmed)) {
      liveSearchActiveRef.current = true;
      keepLiveSearchOnClearRef.current = false;
      const q = trimmed.replace(/^sr\s+/i, '').trim();
      const timer = window.setTimeout(() => {
        onApplyFilter({
          search: q,
          label: q ? `Search "${q}"` : 'Clear search',
        });
      }, 70);
      return () => window.clearTimeout(timer);
    }

    if (liveSearchActiveRef.current && !trimmed) {
      liveSearchActiveRef.current = false;
      if (keepLiveSearchOnClearRef.current) {
        keepLiveSearchOnClearRef.current = false;
      } else {
        onApplyFilter({ search: '', label: 'Clear search' });
      }
    }
  }, [open, input, onApplyFilter]);

  // Zero-Enter Auto-Execute for unambiguous non-destructive navigation & filter commands:
  // tn / tp (template switch) and f m / f o / f all (quick filter toggles)
  useEffect(() => {
    if (!open) return;
    const raw = input.trim();
    if (!raw) return;

    if (parsed.kind === 'switchTemplate' && (parsed.target === 'next' || parsed.target === 'prev')) {
      onSwitchTemplate(parsed.target);
      const label = parsed.target === 'next' ? 'NEXT TPL' : 'PREV TPL';
      setCmdHistory((prev) => [raw, ...prev.filter((c) => c !== raw)].slice(0, MAX_CMD_HISTORY));
      onRecordCommand?.({ raw, summary: label });
      setLastExecuted(label);
      setInput('');
      setSelectedSku(undefined);
      setAmbiguousIdx(0);
      setSuggestionIdx(0);
      setHistoryIdx(-1);
      requestAnimationFrame(() => inputRef.current?.focus());
      return;
    }

    if (parsed.kind === 'filter' && !/^sr(?:\s|$)/i.test(raw)) {
      onApplyFilter({
        search: parsed.search,
        group: parsed.group,
        onlyOrdered: parsed.onlyOrdered,
        onlyInvalid: parsed.onlyInvalid,
        reset: parsed.reset,
        label: parsed.label,
      });
      setCmdHistory((prev) => [raw, ...prev.filter((c) => c !== raw)].slice(0, MAX_CMD_HISTORY));
      onRecordCommand?.({ raw, summary: parsed.label });
      setLastExecuted(parsed.label);
      setInput('');
      setSelectedSku(undefined);
      setAmbiguousIdx(0);
      setSuggestionIdx(0);
      setHistoryIdx(-1);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open, input, parsed, onSwitchTemplate, onApplyFilter, onRecordCommand]);

  // Progressive Grid Selector: resolve exact Row (#5, 1-4, 1,3,5) and optional Day Columns as user types
  const gridSelection = useMemo(() => {
    const rawTrim = input.trim();
    if (!template || !rawTrim || rawTrim.startsWith('/')) {
      return { skuCodes: [] as string[], lineNos: [] as number[], primarySku: null as string | null, dayIndices: [] as number[], explicitHash: false };
    }
    const tokens = rawTrim.split(/\s+/);
    const first = tokens[0];
    const explicitHash = first.startsWith('#');
    const cleanFirst = first.replace(/^#/, '');

    // Ignore 2-char system commands
    if (!explicitHash && ['ex', 'or', 'cl', 'rf', 'ud', 'rd', 'rm', 'tn', 'tp', 'gt', 'gl', 'pn', 'pp', 'gr', 'fm', 'fo', 'fa', 'sr', 'cp', 'fw'].includes(cleanFirst.toLowerCase())) {
      return { skuCodes: [] as string[], lineNos: [] as number[], primarySku: null as string | null, dayIndices: [] as number[], explicitHash: false };
    }

    // Match single line (#5 or 5), comma list (#1,3,5), or range (#1-4)
    if (!/^[\d,\-]+$/.test(cleanFirst)) {
      return { skuCodes: [] as string[], lineNos: [] as number[], primarySku: null as string | null, dayIndices: [] as number[], explicitHash: false };
    }

    const lineSet = new Set<number>();
    for (const part of cleanFirst.split(',')) {
      const seg = part.trim();
      if (!seg) continue;
      if (seg.includes('-')) {
        const rp = seg.split('-');
        if (rp.length === 2 && /^\d+$/.test(rp[0]) && /^\d+$/.test(rp[1])) {
          const start = parseInt(rp[0], 10);
          const end = parseInt(rp[1], 10);
          if (start >= 1 && end >= start) {
            for (let ln = start; ln <= end; ln++) lineSet.add(ln);
          }
        }
      } else if (/^\d+$/.test(seg)) {
        lineSet.add(parseInt(seg, 10));
      }
    }

    const matchedItems = template.items.filter((it) => lineSet.has(Number(it.l)));
    if (matchedItems.length === 0) {
      return { skuCodes: [] as string[], lineNos: [] as number[], primarySku: null as string | null, dayIndices: [] as number[], explicitHash };
    }

    // Optional day selector from token 2+ (e.g. "#5 10 1,3" or "#5 10 wd")
    let dayIndices: number[] = [];
    if (tokens.length >= 3) {
      const dayRaw = tokens.slice(2).join(' ').replace(/\s+/g, '');
      const parsedDays = parseDaySelector(dayRaw, template.days.length);
      if (parsedDays.ok) {
        dayIndices = parsedDays.indices;
      }
    }

    return {
      skuCodes: matchedItems.map((it) => it.c),
      lineNos: matchedItems.map((it) => Number(it.l)),
      primarySku: matchedItems[0]?.c ?? null,
      dayIndices,
      explicitHash,
    };
  }, [input, template]);

  // Sync live highlight & auto-scroll target to MatrixView above
  useEffect(() => {
    if (!open || !onPreviewChange) return;

    const rawTrim = input.trim();
    const firstToken = rawTrim.split(/\s+/)[0]?.replace(/^#/, '') || '';

    if (parsed.kind === 'apply') {
      const skuSet = new Set<string>();
      const daySet = new Set<number>();
      const previewValues: Record<string, number> = {};
      for (const op of parsed.operations) {
        skuSet.add(op.item.c);
        op.dayIndices.forEach((d) => daySet.add(d));
        op.dayUpdates.forEach((u) => {
          previewValues[`${op.item.c}-${u.dayIdx}`] = u.qty;
        });
      }
      const lastOp = parsed.operations[parsed.operations.length - 1];
      onPreviewChange({
        skuCodes: Array.from(skuSet),
        primarySku: lastOp?.item.c ?? null,
        dayIndices: Array.from(daySet),
        query: firstToken,
        previewValues,
      });
      return;
    }

    if (parsed.kind === 'jumpLine') {
      onPreviewChange({
        skuCodes: [parsed.item.c],
        primarySku: parsed.item.c,
        dayIndices: [],
        query: String(parsed.lineNo),
      });
      return;
    }

    // Strict Grid row selection (e.g. "#5", "#5 10", "#1-4", "#1,3,5", or bare "5")
    if (gridSelection.skuCodes.length > 0 && (gridSelection.explicitHash || parsed.kind !== 'ambiguous')) {
      onPreviewChange({
        skuCodes: gridSelection.skuCodes,
        primarySku: gridSelection.primarySku,
        dayIndices: gridSelection.dayIndices,
        query: gridSelection.explicitHash ? String(gridSelection.lineNos[0] ?? '') : '',
      });
      return;
    }

    if (parsed.kind === 'ambiguous' && parsed.matches[ambiguousIdx]) {
      onPreviewChange({
        skuCodes: parsed.matches.map((m) => m.c),
        primarySku: parsed.matches[ambiguousIdx].c,
        dayIndices: parsed.dayIndices,
        query: parsed.query.replace(/^#/, ''),
      });
      return;
    }

    if (suggestions.length > 0 && suggestions[suggestionIdx]) {
      onPreviewChange({
        skuCodes: suggestions.map((s) => s.c),
        primarySku: suggestions[suggestionIdx].c,
        dayIndices: [],
        query: firstToken,
      });
      return;
    }

    if (/^sr\s+/i.test(rawTrim)) {
      const q = rawTrim.replace(/^sr\s+/i, '').trim();
      onPreviewChange(q ? { skuCodes: [], primarySku: null, dayIndices: [], query: q } : null);
      return;
    }

    // Even before a full match, emit raw first token for instant per-character highlight
    if (firstToken && !['ex', 'or', 'cl', 'rf', 'ud', 'rd', 'rm', 'tn', 'tp', 'gt', 'gl', 'pn', 'pp', 'gr', 'fm', 'fo', 'fa', 'sr', 'cp', 'fw'].includes(firstToken.toLowerCase())) {
      onPreviewChange({ skuCodes: [], primarySku: null, dayIndices: [], query: firstToken });
      return;
    }

    onPreviewChange(null);
  }, [open, input, parsed, gridSelection, ambiguousIdx, suggestions, suggestionIdx, onPreviewChange]);

  if (!open) return null;

  const scrollOrderTable = (deltaY: number, isRatio = false) => {
    const el = document.querySelector<HTMLElement>('[data-order-table-scroll="true"]');
    if (!el) return;
    const top = isRatio ? Math.round(el.clientHeight * deltaY) : deltaY;
    el.scrollBy({ top, behavior: isRatio ? 'smooth' : 'auto' });
  };

  const scrollOrderTableX = (deltaX: number) => {
    const el = document.querySelector<HTMLElement>('[data-order-table-scroll="true"]');
    if (!el) return;
    el.scrollBy({ left: deltaX, behavior: 'auto' });
  };

  const toggleHelpInstant = () => {
    if (onToggleCheatsheetRail) {
      onToggleCheatsheetRail();
    } else {
      setShowHelp((v) => !v);
    }
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  useEffect(() => {
    if (open && !modalOpen) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open, modalOpen]);

  const recordHistory = (raw: string, feedback: string) => {
    if (raw) {
      setCmdHistory((prev) => [raw, ...prev.filter((c) => c !== raw)].slice(0, MAX_CMD_HISTORY));
      onRecordCommand?.({ raw, summary: feedback });
    }
    setLastExecuted(feedback);
    setInput('');
    setSelectedSku(undefined);
    setAmbiguousIdx(0);
    setSuggestionIdx(0);
    setHistoryIdx(-1);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const applySuggestion = (item: OrderItem) => {
    setInput(`#${item.l} `);
    setSelectedSku(undefined);
    setSuggestionIdx(0);
    setHistoryIdx(-1);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const commitIfValid = () => {
    const raw = input.trim();

    if (parsed.kind === 'navOrder') {
      setInput('');
      if (onNavigateTab) onNavigateTab('matrix');
      else onTriggerExport();
      recordHistory(raw, 'MODULE: ORDER');
      return;
    }
    if (parsed.kind === 'navExport') {
      setInput('');
      if (onNavigateTab) onNavigateTab('export');
      else onTriggerExport();
      recordHistory(raw, 'MODULE: EXPORT');
      return;
    }
    if (
      (parsed.kind === 'exportSeparate' || parsed.kind === 'exportZip') &&
      !templates.some((t) => t.items.some((it) => it.q.some((q) => Number(q) > 0)))
    ) {
      recordHistory(raw, 'NO QTY TO EXPORT');
      return;
    }
    if (parsed.kind === 'exportSeparate') {
      setInput('');
      onExportSeparate?.();
      recordHistory(raw, 'EXPORT .XLSX (SEPARATE)');
      return;
    }
    if (parsed.kind === 'exportZip') {
      setInput('');
      onExportZip?.();
      recordHistory(raw, 'EXPORT .ZIP (COMBINED)');
      return;
    }
    if (parsed.kind === 'clearAll') {
      setInput('');
      onClearAll?.();
      recordHistory(raw, 'CLEAR ALL QTY');
      return;
    }
    if (parsed.kind === 'exitApp') {
      setInput('');
      onExitApp?.();
      return;
    }
    if (parsed.kind === 'openPresets') {
      onOpenPresets?.();
      setInput('');
      return;
    }
    if (parsed.kind === 'openPar') {
      onOpenPar?.();
      setInput('');
      return;
    }
    if (parsed.kind === 'openHistory') {
      onOpenHistory?.();
      setInput('');
      return;
    }
    if (
      onModuleCommand &&
      (activeModule === 'PA' || activeModule === 'PR' || activeModule === 'HI') &&
      parsed.kind !== 'help'
    ) {
      const fb = onModuleCommand(raw);
      recordHistory(raw, fb || `${activeModule}: ${raw}`);
      setInput('');
      return;
    }
    if (parsed.kind === 'help') {
      toggleHelpInstant();
      setInput('');
      return;
    }
    if (parsed.kind === 'undo') {
      onUndo();
      recordHistory(raw, 'UNDO');
      return;
    }
    if (parsed.kind === 'redo') {
      onRedo();
      recordHistory(raw, 'REDO');
      return;
    }
    if (parsed.kind === 'autoRound') {
      onAutoRound();
      recordHistory(raw, 'AUTO-ROUND MULT');
      return;
    }
    if (parsed.kind === 'jumpLine') {
      onJumpLine?.(parsed.item);
      recordHistory(raw, `JUMP L${parsed.lineNo} ${parsed.item.c}`);
      return;
    }
    if (parsed.kind === 'pageNav') {
      onPageNav?.(parsed.direction);
      recordHistory(raw, parsed.direction === 'next' ? 'PAGE NEXT' : 'PAGE PREV');
      return;
    }
    if (parsed.kind === 'switchTemplate') {
      onSwitchTemplate(parsed.target, parsed.templateId);
      const label =
        parsed.target === 'next'
          ? 'NEXT TPL'
          : parsed.target === 'prev'
            ? 'PREV TPL'
            : `TPL ${parsed.templateId}`;
      recordHistory(raw, label);
      return;
    }
    if (parsed.kind === 'filter') {
      if (/^sr(?:\s|$)/i.test(raw)) {
        // Lock the live search filter and clear the prompt so user can order right away
        keepLiveSearchOnClearRef.current = true;
      }
      onApplyFilter({
        search: parsed.search,
        group: parsed.group,
        onlyOrdered: parsed.onlyOrdered,
        onlyInvalid: parsed.onlyInvalid,
        reset: parsed.reset,
        label: parsed.label,
      });
      recordHistory(raw, parsed.label);
      return;
    }
    if (parsed.kind === 'apply') {
      onApplyOperations(parsed.operations);
      const summary =
        parsed.operations.length === 1
          ? `L${parsed.item.l} ${parsed.item.c} = ${parsed.operations[0].qtyLabel} (${parsed.dayIndices.length}D)`
          : `BATCH ${parsed.operations.length} ITEMS`;
      recordHistory(raw, summary);
      return;
    }
    // Single-Enter commit on ambiguous SKU: select highlighted SKU and commit immediately (1 Enter instead of 2)
    if (parsed.kind === 'ambiguous' && parsed.matches[ambiguousIdx]) {
      const chosenSku = parsed.matches[ambiguousIdx].c;
      const resolved = parseCommand(input, template, chosenSku, templates);
      if (resolved.kind === 'apply') {
        onApplyOperations(resolved.operations);
        const summary =
          resolved.operations.length === 1
            ? `L${resolved.item.l} ${resolved.item.c} = ${resolved.operations[0].qtyLabel} (${resolved.dayIndices.length}D)`
            : `BATCH ${resolved.operations.length} ITEMS`;
        recordHistory(raw, summary);
        return;
      }
      setSelectedSku(chosenSku);
      return;
    }
    if (suggestions.length > 0 && suggestions[suggestionIdx]) {
      applySuggestion(suggestions[suggestionIdx]);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;

    // Toggle Order Terminal closed via Cmd/Ctrl+K (layout-independent TH/EN)
    // Mode is locked per session; close and reopen app to switch modes
    if ((e.metaKey || e.ctrlKey) && (e.code === 'KeyK' || e.key.toLowerCase() === 'k')) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }

    // Escape clears current input (and cancels live search) or closes inline help — NEVER exits Order Terminal Mode
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (cheatsheetOpen && onCloseCheatsheetRail) {
        onCloseCheatsheetRail();
        return;
      }
      if (showHelp) {
        setShowHelp(false);
        return;
      }
      if (input.length > 0) {
        keepLiveSearchOnClearRef.current = false;
        setInput('');
        setSelectedSku(undefined);
        setAmbiguousIdx(0);
        setSuggestionIdx(0);
        setHistoryIdx(-1);
      }
      return;
    }

    // Alt + M / O / A: Instant zero-Enter filter toggles (layout-independent)
    if (e.altKey && !e.ctrlKey && !e.metaKey) {
      if (e.code === 'KeyM') {
        e.preventDefault();
        onApplyFilter({ onlyInvalid: true, label: 'Invalid Multiple Only' });
        setLastExecuted('FILTER: INVALID MULT');
        return;
      }
      if (e.code === 'KeyO') {
        e.preventDefault();
        onApplyFilter({ onlyOrdered: true, label: 'Ordered Only' });
        setLastExecuted('FILTER: ORDERED');
        return;
      }
      if (e.code === 'KeyA') {
        e.preventDefault();
        onApplyFilter({ reset: true, label: 'Show All' });
        setLastExecuted('FILTER: ALL');
        return;
      }
    }

    // Alt + ArrowUp / ArrowDown: recall previous commands from history
    if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      if (cmdHistory.length === 0) return;
      if (e.key === 'ArrowUp') {
        const nextIdx = Math.min(historyIdx + 1, cmdHistory.length - 1);
        setHistoryIdx(nextIdx);
        setInput(cmdHistory[nextIdx]);
        setSelectedSku(undefined);
      } else {
        if (historyIdx <= 0) {
          setHistoryIdx(-1);
          setInput('');
          setSelectedSku(undefined);
        } else {
          const nextIdx = historyIdx - 1;
          setHistoryIdx(nextIdx);
          setInput(cmdHistory[nextIdx]);
          setSelectedSku(undefined);
        }
      }
      return;
    }

    // Fast table scroll (Shift + ArrowDown / ArrowUp)
    if (e.shiftKey && e.key === 'ArrowDown') {
      e.preventDefault();
      scrollOrderTable(0.75, true);
      return;
    }
    if (e.shiftKey && e.key === 'ArrowUp') {
      e.preventDefault();
      scrollOrderTable(-0.75, true);
      return;
    }

    // Function keys F1-F12: instant zero-Enter jump to template W1..W12
    const fnMatch = /^F([1-9]|1[0-2])$/.exec(e.key);
    if (fnMatch && !e.metaKey && !e.ctrlKey) {
      const idx = parseInt(fnMatch[1], 10) - 1;
      const ordered = sortTemplates(templates);
      const target = ordered[idx];
      if (target) {
        e.preventDefault();
        e.stopPropagation();
        onSwitchTemplate('id', target.id);
        setLastExecuted(`F${idx + 1} → ${target.id}`);
        onRecordCommand?.({ raw: `F${idx + 1}`, summary: `TPL ${target.id}` });
        return;
      }
    }

    // Tab:
    // 1) Autocomplete suggestion when visible
    // 2) Select ambiguous SKU without committing (so user can edit qty/days)
    // 3) Zero-Enter Template switch when prompt is empty (Tab = next, Shift+Tab = prev)
    if (e.key === 'Tab') {
      e.preventDefault();
      if (suggestions.length > 0 && suggestions[suggestionIdx]) {
        applySuggestion(suggestions[suggestionIdx]);
        return;
      }
      if (parsed.kind === 'ambiguous' && parsed.matches[ambiguousIdx]) {
        setSelectedSku(parsed.matches[ambiguousIdx].c);
        return;
      }
      if (input.length === 0 && templates.length > 1) {
        const dir = e.shiftKey ? 'prev' : 'next';
        onSwitchTemplate(dir);
        setLastExecuted(dir === 'next' ? 'NEXT TPL' : 'PREV TPL');
      }
      return;
    }

    // Zero-Enter single-key hotkeys when prompt is empty (layout-independent TH/EN)
    if (input.length === 0 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // ? toggles Cheatsheet Rail / Help immediately without Enter
      if (e.key === '?' || (e.code === 'Slash' && e.shiftKey)) {
        e.preventDefault();
        toggleHelpInstant();
        setLastExecuted('TOGGLE REF');
        return;
      }
      // ] / [ switches Next / Prev Template immediately without Enter
      if (e.code === 'BracketRight' && !e.shiftKey && templates.length > 1) {
        e.preventDefault();
        onSwitchTemplate('next');
        setLastExecuted('NEXT TPL');
        return;
      }
      if (e.code === 'BracketLeft' && !e.shiftKey && templates.length > 1) {
        e.preventDefault();
        onSwitchTemplate('prev');
        setLastExecuted('PREV TPL');
        return;
      }
    }

    // Ambiguous SKU chooser navigation
    if (parsed.kind === 'ambiguous' && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      const len = parsed.matches.length;
      setAmbiguousIdx((idx) => (e.key === 'ArrowDown' ? (idx + 1) % len : (idx - 1 + len) % len));
      return;
    }

    // Autocomplete suggestion navigation
    if (suggestions.length > 0 && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      const len = suggestions.length;
      setSuggestionIdx((idx) => (e.key === 'ArrowDown' ? (idx + 1) % len : (idx - 1 + len) % len));
      return;
    }

    // Direct Arrow Keys Table Scrolling (↑/↓ vertical, ←/→ horizontal when prompt is empty)
    if (!e.ctrlKey && !e.metaKey && !e.altKey) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        scrollOrderTable(96);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        scrollOrderTable(-96);
        return;
      }
      if (input.length === 0 && e.key === 'ArrowRight') {
        e.preventDefault();
        scrollOrderTableX(120);
        return;
      }
      if (input.length === 0 && e.key === 'ArrowLeft') {
        e.preventDefault();
        scrollOrderTableX(-120);
        return;
      }
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      commitIfValid();
      return;
    }

    // Always map physical keystrokes (including Thai layout letters & symbols) to EN
    if (!e.ctrlKey && !e.metaKey && !e.altKey) {
      const mappedChar = codeToCrypticChar(e.code, e.shiftKey);
      if (mappedChar !== null && e.key !== mappedChar) {
        e.preventDefault();
        const el = e.currentTarget;
        const start = el.selectionStart ?? input.length;
        const end = el.selectionEnd ?? input.length;
        const nextVal = input.slice(0, start) + mappedChar + input.slice(end);
        setInput(nextVal.toUpperCase());
        setSelectedSku(undefined);
        setAmbiguousIdx(0);
        setHistoryIdx(-1);
        requestAnimationFrame(() => el.setSelectionRange(start + 1, start + 1));
      }
    }
  };

  return (
    <section
      role="region"
      aria-label="Amadeus Monochrome Order Terminal Prompt"
      className="shrink-0 z-30 border-t border-[#262626] bg-[#000000] text-zinc-100 font-mono print:hidden"
    >
      {/* Fallback compact help drawer for screens < lg */}
      {showHelp && (
        <div className="terminal-mouse-lock px-3 py-2 border-b border-[#262626] bg-[#0a0a0a] text-[12px] text-zinc-300 grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div>
            <span className="text-white font-bold">ORDER:</span> #5 10 AL · #2 2M 1-5 · 5 +10 1,3 · 5 CR · CP 1 2-5 · FW 5
          </div>
          <div>
            <span className="text-white font-bold">NAV/FILTER:</span> OR / EP · TN / TP · GT ID · GL 45 · SR · GR · FM/FO/FA
          </div>
          <div>
            <span className="text-white font-bold">EXPORT/SYS:</span> ES XLSX · EZ ZIP · CL CLEAR · RM ROUND · UD/RD · ? HELP · EX HOME
          </div>
        </div>
      )}

      {/* Live Preview / Status Strip (Monochrome — appears only when typing or matching) */}
      {!/^[A-Z]$/i.test(input.trim()) && (parsed.kind !== 'empty' || suggestions.length > 0) && (
        <div className="terminal-mouse-lock px-4 py-2 bg-[#000000] text-xs font-mono uppercase">
          {parsed.kind === 'exitApp' && (
            <div className="flex items-center justify-between gap-2 text-white">
              <span className="inline-flex items-center gap-2 font-bold">
                [EX] Return to Home screen
              </span>
              <span className="text-[12px] px-1.5 py-0.5 bg-[#0a0a0a] text-black font-semibold rounded-none">ENTER</span>
            </div>
          )}

          {parsed.kind === 'navOrder' && (
            <div className="flex items-center justify-between gap-2 text-white">
              <span className="inline-flex items-center gap-2 font-bold">
                [OR] Open Order module
              </span>
              <span className="text-[12px] px-1.5 py-0.5 bg-white text-black font-semibold rounded-none">ENTER</span>
            </div>
          )}

          {parsed.kind === 'navExport' && (
            <div className="flex items-center justify-between gap-2 text-white">
              <span className="inline-flex items-center gap-2 font-bold">
                [EP] Open Export module
              </span>
              <span className="text-[12px] px-1.5 py-0.5 bg-white text-black font-semibold rounded-none">ENTER</span>
            </div>
          )}

          {parsed.kind === 'exportSeparate' && (
            <div className="flex items-center justify-between gap-2 text-white">
              <span className="inline-flex items-center gap-2 font-bold">
                [ES] Export separate .XLSX files (D365FO XML lock)
              </span>
              <span className="text-[12px] px-1.5 py-0.5 bg-[#0a0a0a] text-black font-semibold rounded-none">ENTER</span>
            </div>
          )}

          {parsed.kind === 'exportZip' && (
            <div className="flex items-center justify-between gap-2 text-white">
              <span className="inline-flex items-center gap-2 font-bold">
                [EZ] Export combined .ZIP archive (D365FO XML lock)
              </span>
              <span className="text-[12px] px-1.5 py-0.5 bg-[#0a0a0a] text-black font-semibold rounded-none">ENTER</span>
            </div>
          )}

          {parsed.kind === 'clearAll' && (
            <div className="flex items-center justify-between gap-2 text-white">
              <span className="inline-flex items-center gap-2 font-bold">
                [CL] Clear all quantities in active template (Undo: UD)
              </span>
              <span className="text-[12px] px-1.5 py-0.5 bg-[#0a0a0a] text-black font-semibold rounded-none">ENTER</span>
            </div>
          )}

          {parsed.kind === 'openPresets' && (
            <div className="flex items-center justify-between gap-2 text-white">
              <span className="inline-flex items-center gap-2 font-bold">
                [PR] Open Order Presets
              </span>
              <span className="text-[12px] px-1.5 py-0.5 bg-white text-black font-semibold rounded-none">ENTER</span>
            </div>
          )}

          {parsed.kind === 'openPar' && (
            <div className="flex items-center justify-between gap-2 text-white">
              <span className="inline-flex items-center gap-2 font-bold">
                [PA] Open Par Level Calculator
              </span>
              <span className="text-[12px] px-1.5 py-0.5 bg-white text-black font-semibold rounded-none">ENTER</span>
            </div>
          )}

          {parsed.kind === 'openHistory' && (
            <div className="flex items-center justify-between gap-2 text-white">
              <span className="inline-flex items-center gap-2 font-bold">
                [HI] Open Draft Snapshots / History
              </span>
              <span className="text-[12px] px-1.5 py-0.5 bg-white text-black font-semibold rounded-none">ENTER</span>
            </div>
          )}

          {parsed.kind === 'help' && (
            <div className="flex items-center justify-between gap-2 text-white">
              <span className="inline-flex items-center gap-2 font-bold">
                [?] Toggle inline command reference rail
              </span>
              <span className="text-[12px] px-1.5 py-0.5 bg-white text-black font-semibold rounded-none">ENTER</span>
            </div>
          )}

          {parsed.kind === 'undo' && (
            <div className="flex items-center justify-between gap-2 text-white">
              <span className="inline-flex items-center gap-2 font-bold">
                [UD] Undo last change (or press {modKeyLabel()}Z)
              </span>
              <span className="text-[12px] px-1.5 py-0.5 bg-white text-black font-semibold rounded-none">ENTER</span>
            </div>
          )}

          {parsed.kind === 'redo' && (
            <div className="flex items-center justify-between gap-2 text-white">
              <span className="inline-flex items-center gap-2 font-bold">
                [RD] Redo last change (or press ⇧{modKeyLabel()}Z)
              </span>
              <span className="text-[12px] px-1.5 py-0.5 bg-white text-black font-semibold rounded-none">ENTER</span>
            </div>
          )}

          {parsed.kind === 'autoRound' && (
            <div className="flex items-center justify-between gap-2 text-white">
              <span className="inline-flex items-center gap-2 font-bold">
                [RM] Round up all invalid multiples in {template?.id}
              </span>
              <span className="text-[12px] px-1.5 py-0.5 bg-white text-black font-semibold rounded-none">ENTER</span>
            </div>
          )}

          {parsed.kind === 'jumpLine' && (
            <div className="flex items-center justify-between gap-2 text-white">
              <span className="inline-flex items-center gap-2 font-bold">
                [LIVE JUMP] Jump to L{parsed.lineNo} · {parsed.item.c} — {parsed.item.d}
              </span>
              <span className="text-[12px] px-1.5 py-0.5 border border-[#333333] bg-[#111111] text-zinc-200 font-semibold rounded-none">
                LIVE · ESC clear
              </span>
            </div>
          )}

          {parsed.kind === 'pageNav' && (
            <div className="flex items-center justify-between gap-2 text-white">
              <span className="inline-flex items-center gap-2 font-bold">
                {parsed.direction === 'next' ? '[PAGE] Next page' : '[PAGE] Previous page'}
              </span>
              <span className="text-[12px] px-1.5 py-0.5 bg-white text-black font-semibold rounded-none">ENTER</span>
            </div>
          )}

          {parsed.kind === 'switchTemplate' && (
            <div className="flex items-center justify-between gap-2 text-white">
              <span className="inline-flex items-center gap-2 font-bold">
                {parsed.target === 'next'
                  ? '[TPL] Next template'
                  : parsed.target === 'prev'
                    ? '[TPL] Previous template'
                    : `[TPL] Switch to ${parsed.templateId}`}
              </span>
              <span className="text-[12px] px-1.5 py-0.5 bg-white text-black font-semibold rounded-none">ENTER</span>
            </div>
          )}

          {parsed.kind === 'filter' && (
            <div className="flex items-center justify-between gap-2 text-white">
              <span className="inline-flex items-center gap-2 font-bold">
                [LIVE FILTER] {parsed.label}
              </span>
              <span className="text-[12px] px-1.5 py-0.5 border border-[#333333] bg-[#111111] text-zinc-200 font-semibold rounded-none">
                LIVE · ENTER keep · ESC clear
              </span>
            </div>
          )}

          {suggestions.length > 0 && (
            <div className="space-y-1.5 py-0.5">
              <div className="text-[#a3a3a3]">
                <span>[MATCH {suggestions.length}] ↑/↓ select · TAB fill #Line</span>
              </div>
              <div className="max-h-32 overflow-y-auto no-scrollbar">
                {suggestions.map((m, idx) => (
                  <div
                    key={m.c}
                    ref={(el) => {
                      suggestionRefs.current[idx] = el;
                    }}
                    className={`h-[24px] px-2 flex items-center justify-between gap-2 rounded-none ${
                      idx === suggestionIdx
                        ? 'bg-white text-black font-bold'
                        : 'text-[#e0e0e0]'
                    }`}
                  >
                    <div className="min-w-0 truncate">
                      <span className="inline-block w-[44px]">{String(m.l).padStart(2, '0')}</span>
                      <span className="inline-block w-[96px]">{m.c}</span>
                      <span>{m.d}</span>
                    </div>
                    <span className="shrink-0 tabular-nums">MULT {m.m}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {parsed.kind === 'error' && suggestions.length === 0 && (
            <div className="flex items-center gap-2 text-zinc-200">
              <span className="font-bold px-1 bg-zinc-200 text-black text-[12px] shrink-0">
                ERR:{ERROR_PART_LABELS[parsed.part]}
              </span>
              <span className="truncate">{parsed.message}</span>
            </div>
          )}

          {parsed.kind === 'ambiguous' && (
            <div className="space-y-1.5 py-0.5">
              <div className="text-white font-bold flex items-center gap-1.5">
                [SELECT] &ldquo;{parsed.query}&rdquo; matched {parsed.matches.length} items — ↑/↓ select · ENTER commit (or TAB edit)
              </div>
              <div className="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1 scrollbar-thin">
                {parsed.matches.map((m, idx) => (
                  <div
                    key={m.c}
                    ref={(el) => {
                      ambiguousRefs.current[idx] = el;
                    }}
                    className={`px-2 py-1 border text-xs flex items-center justify-between gap-2 ${
                      idx === ambiguousIdx
                        ? 'border-white bg-white text-black font-semibold rounded-none'
                        : 'border-[#262626] bg-[#000000] rounded-none text-zinc-300'
                    }`}
                  >
                    <div className="min-w-0 truncate">
                      <span className="mr-1.5">L{m.l}</span>
                      <span className="mr-1.5">{m.c}</span>
                      <span>{m.d}</span>
                    </div>
                    <span className="text-[12px] shrink-0 tabular-nums">M:{m.m}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {parsed.kind === 'apply' && template && parsed.operations.length === 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
                <span className="inline-flex items-center gap-1.5 font-bold text-white">
                  <span className="text-[12px] px-1 py-0 bg-white text-black">L{parsed.item.l}</span>
                  {parsed.item.c}
                </span>
                <span className="text-zinc-200 truncate max-w-[260px] sm:max-w-[360px]">{parsed.item.d}</span>
                <span className="text-zinc-300 tabular-nums">
                  = <strong className="text-white">{parsed.operations[0].qtyLabel}</strong>
                </span>
                <div className="inline-flex flex-wrap items-center gap-1">
                  {parsed.dayIndices.map((dIdx) => (
                    <span
                      key={dIdx}
                      className="px-1 py-0 border border-zinc-500 text-[12px] tabular-nums text-zinc-100"
                    >
                      #{dIdx + 1}
                    </span>
                  ))}
                </div>
                {parsed.multipleWarning && (
                  <span className="inline-flex items-center gap-1 text-white font-bold border border-dashed border-white px-1.5 py-0 text-[12px]">
                    [!] {parsed.multipleWarning}
                  </span>
                )}
              </div>
              <div className="text-right shrink-0 tabular-nums">
                <span className="text-zinc-400 mr-1.5">TOTAL:</span>
                <span className="font-bold text-white text-xs">{parsed.previewTotal.toLocaleString()}</span>
              </div>
            </div>
          )}

          {parsed.kind === 'apply' && template && parsed.operations.length > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                <span className="inline-flex items-center gap-1 font-bold text-white shrink-0">
                  [BATCH {parsed.operations.length}]
                </span>
                {parsed.operations.map((op, idx) => (
                  <span
                    key={`${op.item.c}-${idx}`}
                    className="px-1.5 py-0.5 bg-[#111111] rounded-none border border-zinc-600 text-[12px] tabular-nums text-zinc-100"
                  >
                    L{op.item.l}={op.qtyLabel} ({op.dayIndices.length}D)
                  </span>
                ))}
                {parsed.multipleWarning && (
                  <span className="text-white font-bold border border-dashed border-white px-1 text-[12px]">
                    [!] MULT WARN
                  </span>
                )}
              </div>
              <span className="text-[12px] px-1.5 py-0.5 bg-white text-black font-semibold rounded-none shrink-0">
                ENTER COMMIT
              </span>
            </div>
          )}
        </div>
      )}

      {/* Razor-Thin Monochrome Amadeus Command Prompt (100% Keyboard) */}
      <div className="px-4 py-2 border-t border-[#30363d] focus-within:border-[#f1f5f9] bg-[#000000] flex items-center gap-2.5 transition-colors">
        {(activeModule !== 'OR' || (template && !exportMode)) && (
          <span className="text-[12px] font-bold text-white shrink-0 tabular-nums">
            {activeModule !== 'OR' ? activeModule : template?.id}
          </span>
        )}
        <span className="font-bold text-white text-xs select-none shrink-0">&gt;</span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => {
            setInput(e.target.value.replace(/[\u0E00-\u0E7F]/g, '').toUpperCase());
            setSelectedSku(undefined);
            setAmbiguousIdx(0);
            setHistoryIdx(-1);
          }}
          onKeyDown={handleKeyDown}
          onBlur={() => {
            if (open && !modalOpen) requestAnimationFrame(() => inputRef.current?.focus());
          }}
          autoComplete="off"
          spellCheck={false}
          placeholder={activeModule === 'PA' ? '#5 10 2 · 1-4 10 · AP · OR' : activeModule === 'PR' ? 'SV NAME · LD 1 · DL 1 · OR' : activeModule === 'HI' ? 'SV LABEL · LD 1 · DL 1 · OR' : exportMode ? 'CL · OR' : '#5 10 AL'}
          className="flex-1 bg-transparent text-xs font-mono text-white uppercase placeholder:uppercase placeholder:text-[#94a3b8] focus:outline-none min-w-0 caret-white"
        />
        {lastExecuted && lastExecuted !== 'TOGGLE REF' && !lastExecuted.startsWith('MODULE:') && parsed.kind === 'empty' ? (
          <span className="hidden lg:inline-flex items-center gap-1 text-[12px] text-zinc-300 tabular-nums shrink-0 max-w-[260px] truncate">
            {lastExecuted}
          </span>
        ) : null}
      </div>

      {/* Block 6: Fixed Bottom Status Bar — borderless fixed-width terminal slots */}
      <div className="px-4 h-8 border-t border-[#000000] bg-[#000000] flex items-center justify-between gap-3 text-[12px] font-mono text-[#94a3b8] select-none">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-[#ededed] font-bold shrink-0">
            {exportMode ? 'Export' : activeModule === 'PA' ? 'Par Calc' : activeModule === 'PR' ? 'Presets' : activeModule === 'HI' ? 'Snapshots' : activeModule === 'REF' ? 'Reference' : 'Main Page'}
          </span>
          <span className="w-[144px] text-[#9e9e9e] truncate shrink-0">
            CMD · {exportMode ? 'ALL' : template ? template.id : 'NONE'}
          </span>
        </div>
        <div className="flex items-center gap-3 shrink-0 tabular-nums">
          <span className="w-[78px] text-right text-[#8a8a8a]">
            {input.length} input
          </span>
          {!exportMode && (
          <>
          <span className="w-[86px] text-right text-[#a1a1a1] truncate">
            Line:{' '}
            {parsed.kind === 'apply'
              ? parsed.item.l
              : parsed.kind === 'jumpLine'
                ? parsed.lineNo
                : gridSelection.lineNos.length > 0
                  ? gridSelection.lineNos.join(',')
                  : 1}
          </span>
          <span className="hidden sm:inline-block w-[100px] text-right text-[#a1a1a1] truncate">
            Col:{' '}
            {parsed.kind === 'apply' && parsed.dayIndices.length > 0
              ? parsed.dayIndices.map((d) => d + 1).join(',')
              : gridSelection.dayIndices.length > 0
                ? gridSelection.dayIndices.map((d) => d + 1).join(',')
                : 'ALL'}
          </span>
          </>
          )}
          
        </div>
      </div>
    </section>
  );
}
