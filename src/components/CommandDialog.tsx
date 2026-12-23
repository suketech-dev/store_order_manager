import {
  AlertTriangle,
  CheckCircle2,
  CornerDownLeft,
  Download,
  Filter,
  HelpCircle,
  History,
  Layers,
  Redo2,
  Terminal,
  Undo2,
  Wand2,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  getCommandSuggestions,
  parseCommand,
  type ApplyOperation,
} from '../domain/commandParser';
import { codeToCrypticChar, modKeyLabel } from '../domain/keyboard';
import type { OrderItem, OrderTemplate } from '../types/order';

export interface CommandPreviewTarget {
  skuCodes: string[];
  primarySku: string | null;
  dayIndices: number[];
}

export interface CommandFilterPayload {
  search?: string;
  onlyOrdered?: boolean;
  onlyInvalid?: boolean;
  reset?: boolean;
  label: string;
}

interface CommandDialogProps {
  open: boolean;
  template: OrderTemplate | null;
  templates: OrderTemplate[];
  onClose: () => void;
  onApplyOperations: (operations: ApplyOperation[]) => void;
  onTriggerExport: () => void;
  onSwitchTemplate: (target: 'next' | 'prev' | 'id', templateId?: string) => void;
  onApplyFilter: (filter: CommandFilterPayload) => void;
  onUndo: () => void;
  onRedo: () => void;
  onAutoRound: () => void;
  onPreviewChange?: (preview: CommandPreviewTarget | null) => void;
}

const ERROR_PART_LABELS: Record<'syntax' | 'product' | 'qty' | 'days', string> = {
  syntax: 'รูปแบบคำสั่ง',
  product: 'รหัสสินค้า',
  qty: 'จำนวนสั่งซื้อ',
  days: 'ช่วงวันส่ง',
};

const MAX_CMD_HISTORY = 25;

export function CommandDialog({
  open,
  template,
  templates,
  onClose,
  onApplyOperations,
  onTriggerExport,
  onSwitchTemplate,
  onApplyFilter,
  onUndo,
  onRedo,
  onAutoRound,
  onPreviewChange,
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
  const ambiguousRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const suggestionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (open) {
      prevFocusRef.current = document.activeElement as HTMLElement | null;
      setInput('');
      setSelectedSku(undefined);
      setAmbiguousIdx(0);
      setSuggestionIdx(0);
      setHistoryIdx(-1);
      requestAnimationFrame(() => inputRef.current?.focus());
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
      parsed.kind === 'export' ||
      parsed.kind === 'help' ||
      parsed.kind === 'undo' ||
      parsed.kind === 'redo' ||
      parsed.kind === 'autoRound' ||
      parsed.kind === 'switchTemplate' ||
      parsed.kind === 'filter'
    ) {
      return [];
    }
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

  // Sync live highlight & auto-scroll target to MatrixView above
  useEffect(() => {
    if (!open || !onPreviewChange) return;

    if (parsed.kind === 'apply') {
      const skuSet = new Set<string>();
      const daySet = new Set<number>();
      for (const op of parsed.operations) {
        skuSet.add(op.item.c);
        op.dayIndices.forEach((d) => daySet.add(d));
      }
      const lastOp = parsed.operations[parsed.operations.length - 1];
      onPreviewChange({
        skuCodes: Array.from(skuSet),
        primarySku: lastOp?.item.c ?? null,
        dayIndices: Array.from(daySet),
      });
      return;
    }

    if (parsed.kind === 'ambiguous' && parsed.matches[ambiguousIdx]) {
      onPreviewChange({
        skuCodes: [parsed.matches[ambiguousIdx].c],
        primarySku: parsed.matches[ambiguousIdx].c,
        dayIndices: parsed.dayIndices,
      });
      return;
    }

    if (suggestions.length > 0 && suggestions[suggestionIdx]) {
      onPreviewChange({
        skuCodes: [suggestions[suggestionIdx].c],
        primarySku: suggestions[suggestionIdx].c,
        dayIndices: [],
      });
      return;
    }

    onPreviewChange(null);
  }, [open, parsed, ambiguousIdx, suggestions, suggestionIdx, onPreviewChange]);

  if (!open) return null;

  const recordHistory = (raw: string, feedback: string) => {
    if (raw) {
      setCmdHistory((prev) => [raw, ...prev.filter((c) => c !== raw)].slice(0, MAX_CMD_HISTORY));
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

    if (parsed.kind === 'export') {
      onClose();
      onTriggerExport();
      return;
    }
    if (parsed.kind === 'help') {
      setShowHelp((v) => !v);
      setInput('');
      requestAnimationFrame(() => inputRef.current?.focus());
      return;
    }
    if (parsed.kind === 'undo') {
      onUndo();
      recordHistory(raw, 'ย้อนกลับ (Undo)');
      return;
    }
    if (parsed.kind === 'redo') {
      onRedo();
      recordHistory(raw, 'ทำซ้ำ (Redo)');
      return;
    }
    if (parsed.kind === 'autoRound') {
      onAutoRound();
      recordHistory(raw, 'ปัด Multiple ทั้ง Template');
      return;
    }
    if (parsed.kind === 'switchTemplate') {
      onSwitchTemplate(parsed.target, parsed.templateId);
      const label =
        parsed.target === 'next'
          ? 'สลับไป Template ถัดไป'
          : parsed.target === 'prev'
            ? 'สลับไป Template ก่อนหน้า'
            : `สลับไป Template ${parsed.templateId}`;
      recordHistory(raw, label);
      return;
    }
    if (parsed.kind === 'filter') {
      onApplyFilter({
        search: parsed.search,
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
          ? `L${parsed.item.l} ${parsed.item.c} = ${parsed.operations[0].qtyLabel} (${parsed.dayIndices.length} วัน)`
          : `บันทึกชุดคำสั่ง ${parsed.operations.length} รายการ`;
      recordHistory(raw, summary);
      return;
    }
    if (parsed.kind === 'ambiguous' && parsed.matches[ambiguousIdx]) {
      setSelectedSku(parsed.matches[ambiguousIdx].c);
      return;
    }
    if (suggestions.length > 0 && suggestions[suggestionIdx]) {
      applySuggestion(suggestions[suggestionIdx]);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (showHelp) {
        setShowHelp(false);
        return;
      }
      onClose();
      return;
    }

    // Tab autocomplete when suggestions are visible
    if (e.key === 'Tab' && suggestions.length > 0 && suggestions[suggestionIdx]) {
      e.preventDefault();
      applySuggestion(suggestions[suggestionIdx]);
      return;
    }

    if (parsed.kind === 'ambiguous' && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      const len = parsed.matches.length;
      setAmbiguousIdx((idx) => (e.key === 'ArrowDown' ? (idx + 1) % len : (idx - 1 + len) % len));
      return;
    }

    if (suggestions.length > 0 && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      const len = suggestions.length;
      setSuggestionIdx((idx) => (e.key === 'ArrowDown' ? (idx + 1) % len : (idx - 1 + len) % len));
      return;
    }

    // Terminal-style command history navigation
    if (parsed.kind !== 'ambiguous' && cmdHistory.length > 0 && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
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

    if (e.key === 'Enter') {
      e.preventDefault();
      commitIfValid();
      return;
    }

    // Allow free Thai typing inside "/<search>" queries after the leading "/"
    const isSlashSearchBody = input.startsWith('/') && (e.currentTarget.selectionStart ?? input.length) > 0;
    if (!isSlashSearchBody && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const mappedChar = codeToCrypticChar(e.code, e.shiftKey);
      if (mappedChar !== null && e.key !== mappedChar) {
        e.preventDefault();
        const el = e.currentTarget;
        const start = el.selectionStart ?? input.length;
        const end = el.selectionEnd ?? input.length;
        const nextVal = input.slice(0, start) + mappedChar + input.slice(end);
        setInput(nextVal);
        setSelectedSku(undefined);
        setAmbiguousIdx(0);
        setHistoryIdx(-1);
        requestAnimationFrame(() => el.setSelectionRange(start + 1, start + 1));
      }
    }
  };

  const canCommit =
    parsed.kind === 'apply' ||
    parsed.kind === 'export' ||
    parsed.kind === 'help' ||
    parsed.kind === 'undo' ||
    parsed.kind === 'redo' ||
    parsed.kind === 'autoRound' ||
    parsed.kind === 'switchTemplate' ||
    parsed.kind === 'filter' ||
    parsed.kind === 'ambiguous' ||
    suggestions.length > 0;

  return (
    <section
      role="region"
      aria-label="แถบคำสั่งด่วน Cryptic (Amadeus Pro Mode)"
      className="shrink-0 z-30 border-t-2 border-teal-600 dark:border-teal-500 bg-zinc-950 text-zinc-100 shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.45)] print:hidden view-animate"
    >
      {/* Toggleable Quick Cheatsheet Drawer (? command) */}
      {showHelp && (
        <div className="px-3 sm:px-4 py-2.5 border-b border-zinc-800 bg-zinc-900 text-xs">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="font-semibold text-teal-400 inline-flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5" /> โพยคำสั่ง Amadeus Pro (v5.3.0)
            </span>
            <button
              type="button"
              onClick={() => setShowHelp(false)}
              className="text-[11px] text-zinc-400 hover:text-zinc-200 px-1.5 py-0.5 rounded bg-zinc-800"
            >
              ปิด (Esc)
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px] text-zinc-300">
            <div className="space-y-1 bg-zinc-950/60 border border-zinc-800 rounded-lg p-2">
              <div className="text-teal-300 font-semibold">สั่งซื้อ & Smart Qty</div>
              <div><code className="font-mono text-white">5 10 all</code> สั่ง Line 5 = 10 ทุกวัน</div>
              <div><code className="font-mono text-white">#2 2m 1-5</code> สั่ง 2 เท่าของ Multiple</div>
              <div><code className="font-mono text-white">5 +10 1,3,5</code> / <code className="font-mono text-white">5 -5 all</code> เพิ่ม-ลดยอดเดิม</div>
              <div><code className="font-mono text-white">5 c</code> ล้างแถว · <code className="font-mono text-white">;</code> คั่นสั่งหลายแถว</div>
            </div>
            <div className="space-y-1 bg-zinc-950/60 border border-zinc-800 rounded-lg p-2">
              <div className="text-teal-300 font-semibold">สลับแท็บ & กรองตาราง</div>
              <div><code className="font-mono text-white">t f3</code> / <code className="font-mono text-white">t a1.6</code> สลับ Template</div>
              <div><code className="font-mono text-white">tn</code> / <code className="font-mono text-white">tp</code> แท็บถัดไป / ก่อนหน้า</div>
              <div><code className="font-mono text-white">/milk</code> ค้นหาในตาราง (<code className="font-mono text-white">/</code> ล้างค้นหา)</div>
              <div><code className="font-mono text-white">f m</code> ผิด Mult · <code className="font-mono text-white">f o</code> ที่สั่ง · <code className="font-mono text-white">f all</code> ทั้งหมด</div>
            </div>
            <div className="space-y-1 bg-zinc-950/60 border border-zinc-800 rounded-lg p-2">
              <div className="text-teal-300 font-semibold">จัดการด่วน & Autocomplete</div>
              <div><code className="font-mono text-white">u</code> / <code className="font-mono text-white">r</code> Undo / Redo · <code className="font-mono text-white">round</code> ปัด Mult</div>
              <div><code className="font-mono text-white">x</code> ส่งออก D365FO ZIP</div>
              <div>พิมพ์ชื่อสินค้า (เช่น <code className="font-mono text-white">whip</code>) แล้วกด <kbd className="px-1 rounded bg-zinc-800 text-zinc-200">Tab</kbd></div>
              <div>กด <kbd className="px-1 rounded bg-zinc-800 text-zinc-200">↑/↓</kbd> เรียกคำสั่งล่าสุด</div>
            </div>
          </div>
        </div>
      )}

      {/* Compact Live Preview / Status Strip above the command prompt */}
      <div className="px-3 sm:px-4 py-1.5 border-b border-zinc-800/90 bg-zinc-900/80 text-xs">
        {parsed.kind === 'empty' && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-zinc-400">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-teal-400 font-semibold inline-flex items-center gap-1">
                <Terminal className="w-3.5 h-3.5" /> AMADEUS PRO
              </span>
              <span><code className="font-mono text-zinc-200">5 2m all</code> พหุคูณ</span>
              <span><code className="font-mono text-zinc-200">5 +10 1-5</code> เพิ่ม/ลด</span>
              <span><code className="font-mono text-zinc-200">5 c</code> ล้างแถว</span>
              <span><code className="font-mono text-zinc-200">t f1.8</code> สลับแท็บ</span>
              <span><code className="font-mono text-zinc-200">/ค้นหา</code> · <code className="font-mono text-zinc-200">f m</code></span>
              <span><code className="font-mono text-zinc-200">?</code> โพยคำสั่ง</span>
              {cmdHistory.length > 0 && (
                <span className="hidden xl:inline-flex items-center gap-1 text-zinc-500">
                  <History className="w-3 h-3" /> ↑/↓ ล่าสุด
                </span>
              )}
            </div>
            {lastExecuted && (
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 font-mono tabular-nums">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> {lastExecuted}
              </span>
            )}
          </div>
        )}

        {parsed.kind === 'export' && (
          <div className="flex items-center justify-between gap-2 text-teal-300">
            <span className="inline-flex items-center gap-2 font-medium">
              <Download className="w-3.5 h-3.5 shrink-0" />
              เปิดหน้าตรวจสอบ Pre-Flight และส่งออกไฟล์ D365FO ZIP
            </span>
            <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-teal-700 text-white">Enter</span>
          </div>
        )}

        {parsed.kind === 'help' && (
          <div className="flex items-center justify-between gap-2 text-teal-300">
            <span className="inline-flex items-center gap-2 font-medium">
              <HelpCircle className="w-3.5 h-3.5 shrink-0" />
              {showHelp ? 'ซ่อนโพยคำสั่ง Amadeus Pro' : 'แสดงโพยคำสั่ง Amadeus Pro ทั้งหมด'}
            </span>
            <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-teal-700 text-white">Enter</span>
          </div>
        )}

        {parsed.kind === 'undo' && (
          <div className="flex items-center justify-between gap-2 text-sky-300">
            <span className="inline-flex items-center gap-2 font-medium">
              <Undo2 className="w-3.5 h-3.5 shrink-0" /> ย้อนกลับการแก้ไขล่าสุด (Undo)
            </span>
            <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-sky-700 text-white">Enter</span>
          </div>
        )}

        {parsed.kind === 'redo' && (
          <div className="flex items-center justify-between gap-2 text-sky-300">
            <span className="inline-flex items-center gap-2 font-medium">
              <Redo2 className="w-3.5 h-3.5 shrink-0" /> ทำซ้ำการแก้ไข (Redo)
            </span>
            <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-sky-700 text-white">Enter</span>
          </div>
        )}

        {parsed.kind === 'autoRound' && (
          <div className="flex items-center justify-between gap-2 text-amber-300">
            <span className="inline-flex items-center gap-2 font-medium">
              <Wand2 className="w-3.5 h-3.5 shrink-0" /> ปัดยอดขึ้นตาม Multiple ที่ผิดทั้งหมดใน Template {template?.id}
            </span>
            <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-amber-700 text-white">Enter</span>
          </div>
        )}

        {parsed.kind === 'switchTemplate' && (
          <div className="flex items-center justify-between gap-2 text-teal-300">
            <span className="inline-flex items-center gap-2 font-medium">
              <Layers className="w-3.5 h-3.5 shrink-0" />
              {parsed.target === 'next'
                ? 'สลับไปยัง Template ถัดไป'
                : parsed.target === 'prev'
                  ? 'สลับไปยัง Template ก่อนหน้า'
                  : `สลับไปยัง Template ${parsed.templateId}`}
            </span>
            <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-teal-700 text-white">Enter</span>
          </div>
        )}

        {parsed.kind === 'filter' && (
          <div className="flex items-center justify-between gap-2 text-cyan-300">
            <span className="inline-flex items-center gap-2 font-medium">
              <Filter className="w-3.5 h-3.5 shrink-0" /> {parsed.label}
            </span>
            <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-cyan-700 text-white">Enter</span>
          </div>
        )}

        {/* Tab Autocomplete Suggestions while typing product name / SKU / Line */}
        {suggestions.length > 0 && (
          <div className="space-y-1.5 py-0.5">
            <div className="text-cyan-300 font-semibold flex items-center justify-between gap-2">
              <span>รายการที่ตรงกัน ({suggestions.length}) — กด ↑/↓ เลือก แล้วกด Tab เพื่อเติม #Line</span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-950 border border-cyan-700 text-cyan-200">
                Tab เติมรหัส
              </span>
            </div>
            <div className="max-h-32 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1 scrollbar-thin">
              {suggestions.map((m, idx) => (
                <button
                  key={m.c}
                  ref={(el) => {
                    suggestionRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={() => applySuggestion(m)}
                  className={`text-left px-2.5 py-1 rounded-lg border text-xs flex items-center justify-between gap-2 transition ${
                    idx === suggestionIdx
                      ? 'border-cyan-400 bg-cyan-950/70 text-white'
                      : 'border-zinc-800 bg-zinc-950/70 text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  <div className="min-w-0 truncate">
                    <span className="font-mono text-[10px] px-1 py-0.5 rounded bg-zinc-800 text-cyan-300 mr-1.5">
                      #{m.l}
                    </span>
                    <span className="font-mono font-semibold text-teal-400 mr-1.5">{m.c}</span>
                    <span>{m.d}</span>
                  </div>
                  <span className="text-[10px] text-zinc-400 shrink-0 tabular-nums">M:{m.m}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {parsed.kind === 'error' && suggestions.length === 0 && (
          <div className="flex items-center gap-2 text-rose-300">
            <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            <span className="font-semibold shrink-0">[{ERROR_PART_LABELS[parsed.part]}]</span>
            <span className="truncate">{parsed.message}</span>
          </div>
        )}

        {parsed.kind === 'ambiguous' && (
          <div className="space-y-1.5 py-0.5">
            <div className="text-amber-300 font-semibold flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              &ldquo;{parsed.query}&rdquo; ตรงกับ {parsed.matches.length} รายการ (เลขแถว / ท้ายรหัส) — กด ↑/↓ เพื่อเลือก แล้วกด Enter
            </div>
            <div className="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1 scrollbar-thin">
              {parsed.matches.map((m, idx) => (
                <button
                  key={m.c}
                  ref={(el) => {
                    ambiguousRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={() => setSelectedSku(m.c)}
                  className={`text-left px-2.5 py-1.5 rounded-lg border text-xs flex items-center justify-between gap-2 transition ${
                    idx === ambiguousIdx
                      ? 'border-teal-400 bg-teal-950/80 text-white'
                      : 'border-zinc-800 bg-zinc-950/70 text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  <div className="min-w-0 truncate">
                    <span className="font-mono text-[10px] px-1 py-0.5 rounded bg-zinc-800 text-zinc-300 mr-1.5">
                      L{m.l}
                    </span>
                    <span className="font-mono font-semibold text-teal-400 mr-1.5">{m.c}</span>
                    <span>{m.d}</span>
                  </div>
                  <span className="text-[10px] text-zinc-400 shrink-0 tabular-nums">M:{m.m}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {parsed.kind === 'apply' && template && parsed.operations.length === 1 && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
              <span className="inline-flex items-center gap-1.5 font-mono font-bold text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span className="text-[10px] px-1 py-0.5 rounded bg-emerald-950 border border-emerald-700 text-emerald-300">
                  L{parsed.item.l}
                </span>
                {parsed.item.c}
              </span>
              <span className="text-zinc-100 font-medium truncate max-w-[260px] sm:max-w-[360px]">
                {parsed.item.d}
              </span>
              <span className="text-zinc-400 tabular-nums">
                = <strong className="text-white">{parsed.operations[0].qtyLabel}</strong>
              </span>
              <div className="inline-flex flex-wrap items-center gap-1">
                {parsed.dayIndices.map((dIdx) => (
                  <span
                    key={dIdx}
                    className="px-1.5 py-0.5 rounded bg-teal-950 border border-teal-700/80 text-[10px] font-mono tabular-nums text-teal-200"
                  >
                    #{dIdx + 1} ({template.days[dIdx]?.date?.slice(0, 5) || `D${dIdx + 1}`})
                  </span>
                ))}
              </div>
              {parsed.multipleWarning && (
                <span className="inline-flex items-center gap-1 text-amber-300 font-medium">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  {parsed.multipleWarning}
                </span>
              )}
            </div>
            <div className="text-right shrink-0 tabular-nums">
              <span className="text-zinc-400 mr-1.5">รวมแถวใหม่:</span>
              <span className="font-bold text-teal-300 text-sm">{parsed.previewTotal.toLocaleString()}</span>
            </div>
          </div>
        )}

        {parsed.kind === 'apply' && template && parsed.operations.length > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-400 shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" /> ชุดคำสั่ง {parsed.operations.length} รายการ:
              </span>
              {parsed.operations.map((op, idx) => (
                <span
                  key={`${op.item.c}-${idx}`}
                  className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-[11px] font-mono tabular-nums text-zinc-200"
                >
                  L{op.item.l}={op.qtyLabel} ({op.dayIndices.length}ว)
                </span>
              ))}
              {parsed.multipleWarning && (
                <span className="inline-flex items-center gap-1 text-amber-300 font-medium">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> มีรายการไม่ลงตัว Multiple
                </span>
              )}
            </div>
            <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-emerald-700 text-white shrink-0">
              Enter บันทึกทั้งหมด
            </span>
          </div>
        )}
      </div>

      {/* Amadeus-style Single-Line Command Prompt */}
      <div className="px-3 sm:px-4 py-2 flex items-center gap-2.5">
        {template && (
          <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-teal-900/80 text-teal-200 border border-teal-700 shrink-0">
            {template.id}
          </span>
        )}
        <span className="font-mono font-bold text-teal-400 text-base select-none shrink-0">&gt;</span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setSelectedSku(undefined);
            setAmbiguousIdx(0);
            setHistoryIdx(-1);
          }}
          onKeyDown={handleKeyDown}
          autoComplete="off"
          spellCheck={false}
          placeholder="เช่น 5 2m all, 5 +10 1-5, 5 c, 1 12 all; 2 5 1-3, t f1.8, /milk, f m หรือพิมพ์ชื่อแล้วกด Tab"
          className="flex-1 bg-transparent text-sm sm:text-base font-mono text-white placeholder:font-sans placeholder:text-zinc-500 focus:outline-none min-w-0"
        />
        <span className="hidden xl:inline text-[11px] text-zinc-500 shrink-0">
          แป้นไทย/อังกฤษ · <kbd className="font-mono text-zinc-400">{modKeyLabel()}+Z</kbd> ย้อนกลับ
        </span>
        <button
          type="button"
          onClick={() => setShowHelp((v) => !v)}
          title="โพยคำสั่ง (?)"
          className={`h-8 px-2 rounded-lg border text-xs inline-flex items-center gap-1 shrink-0 transition ${
            showHelp
              ? 'border-teal-500 bg-teal-900/60 text-teal-200'
              : 'border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100'
          }`}
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span className="hidden sm:inline font-mono text-[10px]">?</span>
        </button>
        <button
          type="button"
          disabled={!canCommit}
          onClick={commitIfValid}
          className="h-8 px-3 rounded-lg bg-teal-600 hover:bg-teal-500 disabled:opacity-35 text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0 transition"
        >
          <CornerDownLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">
            {parsed.kind === 'ambiguous' ? 'เลือก' : suggestions.length > 0 ? 'เติม #Line' : 'ยืนยัน'}
          </span>
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="ปิดแถบคำสั่ง (Esc)"
          title="ปิดแถบคำสั่ง (Esc)"
          className="h-8 px-2 rounded-lg border border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 text-xs inline-flex items-center gap-1 shrink-0 transition"
        >
          <span className="hidden sm:inline font-mono text-[10px]">Esc</span>
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </section>
  );
}
