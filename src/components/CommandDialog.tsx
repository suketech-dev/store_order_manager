import {
  AlertTriangle,
  CheckCircle2,
  CornerDownLeft,
  Download,
  History,
  Terminal,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { parseCommand } from '../domain/commandParser';
import { codeToCrypticChar, modKeyLabel } from '../domain/keyboard';
import type { OrderItem, OrderTemplate } from '../types/order';

interface CommandDialogProps {
  open: boolean;
  template: OrderTemplate | null;
  onClose: () => void;
  onApplyCommand: (payload: { item: OrderItem; qty: number; dayIndices: number[] }) => void;
  onTriggerExport: () => void;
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
  onClose,
  onApplyCommand,
  onTriggerExport,
}: CommandDialogProps) {
  const [input, setInput] = useState('');
  const [selectedSku, setSelectedSku] = useState<string | undefined>(undefined);
  const [ambiguousIdx, setAmbiguousIdx] = useState(0);
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const [lastExecuted, setLastExecuted] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);
  const ambiguousRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (open) {
      prevFocusRef.current = document.activeElement as HTMLElement | null;
      setInput('');
      setSelectedSku(undefined);
      setAmbiguousIdx(0);
      setHistoryIdx(-1);
      requestAnimationFrame(() => inputRef.current?.focus());
    } else if (prevFocusRef.current) {
      const el = prevFocusRef.current;
      prevFocusRef.current = null;
      requestAnimationFrame(() => {
        if (document.contains(el)) el.focus();
      });
    }
  }, [open]);

  const parsed = useMemo(
    () => parseCommand(input, template, selectedSku),
    [input, template, selectedSku],
  );

  useEffect(() => {
    if (parsed.kind === 'ambiguous') {
      ambiguousRefs.current[ambiguousIdx]?.scrollIntoView({ block: 'nearest' });
    }
  }, [parsed.kind, ambiguousIdx]);

  if (!open) return null;

  const commitIfValid = () => {
    if (parsed.kind === 'export') {
      onClose();
      onTriggerExport();
      return;
    }
    if (parsed.kind === 'apply') {
      const committedRaw = input.trim();
      onApplyCommand({ item: parsed.item, qty: parsed.qty, dayIndices: parsed.dayIndices });
      if (committedRaw) {
        setCmdHistory((prev) => [committedRaw, ...prev.filter((c) => c !== committedRaw)].slice(0, MAX_CMD_HISTORY));
        setLastExecuted(`${parsed.item.c} = ${parsed.qty.toLocaleString()} (${parsed.dayIndices.length} วัน)`);
      }
      // Stay open & focused for rapid Amadeus-style consecutive entries
      setInput('');
      setSelectedSku(undefined);
      setAmbiguousIdx(0);
      setHistoryIdx(-1);
      requestAnimationFrame(() => inputRef.current?.focus());
      return;
    }
    if (parsed.kind === 'ambiguous' && parsed.matches[ambiguousIdx]) {
      setSelectedSku(parsed.matches[ambiguousIdx].c);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose();
      return;
    }

    if (parsed.kind === 'ambiguous' && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      const len = parsed.matches.length;
      setAmbiguousIdx((idx) => (e.key === 'ArrowDown' ? (idx + 1) % len : (idx - 1 + len) % len));
      return;
    }

    // Terminal-style command history navigation when not choosing ambiguous SKU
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

    // Convert Thai layout keys (digits 0-9, letters a-z, comma, hyphen) into ASCII automatically
    if (!e.ctrlKey && !e.metaKey && !e.altKey) {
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

  return (
    <section
      role="region"
      aria-label="แถบคำสั่งด่วน Cryptic (Amadeus Mode)"
      className="shrink-0 z-30 border-t-2 border-teal-600 dark:border-teal-500 bg-zinc-950 text-zinc-100 shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.45)] print:hidden view-animate"
    >
      {/* Compact Live Preview / Status Strip above the command prompt */}
      <div className="px-3 sm:px-4 py-1.5 border-b border-zinc-800/90 bg-zinc-900/80 text-xs">
        {parsed.kind === 'empty' && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-zinc-400">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-teal-400 font-semibold inline-flex items-center gap-1">
                <Terminal className="w-3.5 h-3.5" /> CRYPTIC MODE
              </span>
              <span>
                <code className="font-mono text-zinc-200">5 10 all</code> เลขแถว/ท้ายรหัส
              </span>
              <span>
                <code className="font-mono text-zinc-200">24 10 2,4,6</code> ระบุวัน
              </span>
              <span>
                <code className="font-mono text-zinc-200">24 12 1-5</code> ช่วงวัน
              </span>
              <span>
                <code className="font-mono text-zinc-200">x</code> ส่งออก ZIP
              </span>
              {cmdHistory.length > 0 && (
                <span className="hidden md:inline-flex items-center gap-1 text-zinc-500">
                  <History className="w-3 h-3" /> ↑/↓ คำสั่งล่าสุด
                </span>
              )}
            </div>
            {lastExecuted && (
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 font-mono tabular-nums">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> บันทึกแล้ว: {lastExecuted}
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

        {parsed.kind === 'error' && (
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
                    <span className="font-mono text-[10px] px-1 py-0.5 rounded bg-zinc-800 text-zinc-300 mr-1.5">L{m.l}</span><span className="font-mono font-semibold text-teal-400 mr-1.5">{m.c}</span>
                    <span>{m.d}</span>
                  </div>
                  <span className="text-[10px] text-zinc-400 shrink-0 tabular-nums">M:{m.m}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {parsed.kind === 'apply' && template && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
              <span className="inline-flex items-center gap-1.5 font-mono font-bold text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span className="text-[10px] px-1 py-0.5 rounded bg-emerald-950 border border-emerald-700 text-emerald-300">L{parsed.item.l}</span>
                {parsed.item.c}
              </span>
              <span className="text-zinc-100 font-medium truncate max-w-[260px] sm:max-w-[360px]">
                {parsed.item.d}
              </span>
              <span className="text-zinc-400 tabular-nums">
                = <strong className="text-white">{parsed.qty.toLocaleString()}</strong>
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
          placeholder="พิมพ์คำสั่งด่วน เช่น 5 10 all, #5 10 all หรือ 22 20 all แล้วกด Enter (Esc เพื่อปิด)"
          className="flex-1 bg-transparent text-sm sm:text-base font-mono text-white placeholder:font-sans placeholder:text-zinc-500 focus:outline-none min-w-0"
        />
        <span className="hidden lg:inline text-[11px] text-zinc-500 shrink-0">
          แป้นไทย/อังกฤษ · <kbd className="font-mono text-zinc-400">{modKeyLabel()}+Z</kbd> ย้อนกลับ
        </span>
        <button
          type="button"
          disabled={parsed.kind !== 'apply' && parsed.kind !== 'export' && parsed.kind !== 'ambiguous'}
          onClick={commitIfValid}
          className="h-8 px-3 rounded-lg bg-teal-600 hover:bg-teal-500 disabled:opacity-35 text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0 transition"
        >
          <CornerDownLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{parsed.kind === 'ambiguous' ? 'เลือก' : 'ยืนยัน'}</span>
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
