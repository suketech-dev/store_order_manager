import { AlertTriangle, CheckCircle2, CornerDownLeft, Download, Terminal, X, XCircle } from 'lucide-react';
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
  const inputRef = useRef<HTMLInputElement>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);
  const ambiguousRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (open) {
      prevFocusRef.current = document.activeElement as HTMLElement | null;
      setInput('');
      setSelectedSku(undefined);
      setAmbiguousIdx(0);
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
      onApplyCommand({ item: parsed.item, qty: parsed.qty, dayIndices: parsed.dayIndices });
      onClose();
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
        requestAnimationFrame(() => el.setSelectionRange(start + 1, start + 1));
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ช่องคำสั่งด่วน Cryptic"
      className="fixed inset-0 z-50 flex items-start justify-center bg-zinc-900/55 backdrop-blur-sm p-4 pt-16 sm:pt-24"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-700 rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden view-animate"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-zinc-200 dark:border-slate-800 flex items-center gap-2.5">
          <Terminal className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setSelectedSku(undefined);
              setAmbiguousIdx(0);
            }}
            onKeyDown={handleKeyDown}
            autoComplete="off"
            spellCheck={false}
            placeholder="พิมพ์คำสั่ง เช่น 22 20 all หรือ 24 10 2,4,6 หรือ x เพื่อส่งออก"
            className="flex-1 bg-transparent text-sm sm:text-base font-mono text-zinc-900 dark:text-zinc-100 placeholder:font-sans placeholder:text-zinc-400 focus:outline-none"
          />
          {template && (
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-700 shrink-0">
              {template.id}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดช่องคำสั่ง"
            className="p-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-slate-800 text-zinc-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 min-h-[120px]">
          {parsed.kind === 'empty' && (
            <div className="space-y-2 text-xs text-zinc-500 dark:text-slate-400">
              <div className="font-semibold text-zinc-700 dark:text-zinc-200">
                รูปแบบคำสั่ง: <code className="font-mono text-teal-700 dark:text-teal-400">&lt;สินค้า&gt; &lt;จำนวน&gt; &lt;วัน&gt;</code> (ค้นเฉพาะใน {template?.id || 'Template ปัจจุบัน'})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                <div className="rounded-lg bg-zinc-50 dark:bg-slate-900 px-2.5 py-1.5 border border-zinc-200/70 dark:border-slate-800">
                  <code className="font-mono font-semibold text-zinc-800 dark:text-zinc-100">22 20 all</code> · ใส่ 20 ทุกวัน
                </div>
                <div className="rounded-lg bg-zinc-50 dark:bg-slate-900 px-2.5 py-1.5 border border-zinc-200/70 dark:border-slate-800">
                  <code className="font-mono font-semibold text-zinc-800 dark:text-zinc-100">24 10 2,4,6</code> · วันที่ 2, 4, 6
                </div>
                <div className="rounded-lg bg-zinc-50 dark:bg-slate-900 px-2.5 py-1.5 border border-zinc-200/70 dark:border-slate-800">
                  <code className="font-mono font-semibold text-zinc-800 dark:text-zinc-100">24 12 1-5</code> · ช่วงวันที่ 1 ถึง 5
                </div>
                <div className="rounded-lg bg-zinc-50 dark:bg-slate-900 px-2.5 py-1.5 border border-zinc-200/70 dark:border-slate-800">
                  <code className="font-mono font-semibold text-zinc-800 dark:text-zinc-100">x</code> · เปิดหน้าสรุปก่อนส่งออก
                </div>
              </div>
            </div>
          )}

          {parsed.kind === 'export' && (
            <div className="rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/30 p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-sm text-teal-900 dark:text-teal-200">
                <Download className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                <span>เปิดหน้าตรวจสอบ Pre-Flight และส่งออกไฟล์ D365FO ZIP</span>
              </div>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-teal-700 text-white shrink-0">Enter</span>
            </div>
          )}

          {parsed.kind === 'error' && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 p-3 flex items-start gap-2.5 text-xs text-rose-900 dark:text-rose-200">
              <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">ผิดที่ส่วน: {ERROR_PART_LABELS[parsed.part]}</div>
                <div className="mt-0.5">{parsed.message}</div>
              </div>
            </div>
          )}

          {parsed.kind === 'ambiguous' && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                เลขท้าย "{parsed.query}" ตรงกับ {parsed.matches.length} รายการ — กรุณาเลือกรายการที่ต้องการ (↑/↓ แล้วกด Enter)
              </div>
              <div className="max-h-48 overflow-y-auto space-y-1 scrollbar-thin">
                {parsed.matches.map((m, idx) => (
                  <button
                    key={m.c}
                    ref={(el) => {
                      ambiguousRefs.current[idx] = el;
                    }}
                    type="button"
                    onClick={() => setSelectedSku(m.c)}
                    className={`w-full text-left px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 transition ${
                      idx === ambiguousIdx
                        ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/40 text-teal-950 dark:text-teal-100'
                        : 'border-zinc-200 dark:border-slate-800 hover:bg-zinc-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="min-w-0 truncate">
                      <span className="font-mono font-semibold text-teal-700 dark:text-teal-400 mr-2">{m.c}</span>
                      <span className="text-zinc-800 dark:text-zinc-100">{m.d}</span>
                    </div>
                    <span className="text-[11px] text-zinc-500 shrink-0 tabular-nums">Mult {m.m}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {parsed.kind === 'apply' && template && (
            <div className="space-y-2.5">
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/25 p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="font-mono text-xs font-bold text-teal-800 dark:text-teal-300">{parsed.item.c}</span>
                      <span className="text-[11px] text-zinc-500 tabular-nums">· Mult {parsed.item.m}</span>
                    </div>
                    <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5 truncate">
                      {parsed.item.d}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[11px] text-zinc-500">ยอดรวมแถวใหม่</div>
                    <div className="text-base font-bold text-teal-800 dark:text-teal-300 tabular-nums">
                      {parsed.previewTotal.toLocaleString()}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-emerald-200/70 dark:border-emerald-800/60 text-xs">
                  <span className="text-zinc-600 dark:text-slate-300">
                    ตั้งค่าเป็น <strong className="tabular-nums text-zinc-900 dark:text-white">{parsed.qty.toLocaleString()}</strong> ในวันที่:
                  </span>
                  {parsed.dayIndices.map((dIdx) => (
                    <span
                      key={dIdx}
                      className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-[11px] font-mono tabular-nums text-emerald-900 dark:text-emerald-200"
                    >
                      #{dIdx + 1} ({template.days[dIdx]?.date?.slice(0, 5) || `D${dIdx + 1}`})
                    </span>
                  ))}
                </div>
              </div>

              {parsed.multipleWarning && (
                <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-2.5 flex items-start gap-2 text-xs text-amber-900 dark:text-amber-200">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>{parsed.multipleWarning}</span>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-4 py-2.5 bg-zinc-50 dark:bg-slate-900/60 border-t border-zinc-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-zinc-500 dark:text-slate-400">
          <span>
            รองรับแป้นไทย/อังกฤษเต็มรูปแบบ · ย้อนกลับได้ด้วย <kbd className="font-mono">{modKeyLabel()}+Z</kbd>
          </span>
          <button
            type="button"
            disabled={parsed.kind !== 'apply' && parsed.kind !== 'export' && parsed.kind !== 'ambiguous'}
            onClick={commitIfValid}
            className="px-3 py-1 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-40 text-white text-xs font-medium inline-flex items-center gap-1"
          >
            <CornerDownLeft className="w-3.5 h-3.5" />
            {parsed.kind === 'ambiguous' ? 'เลือกรายการ' : 'ยืนยัน (Enter)'}
          </button>
        </div>
      </div>
    </div>
  );
}
