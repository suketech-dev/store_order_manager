import {
  Bookmark,
  Calculator,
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
  Table2,
  Undo2,
  Wand2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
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
  onUpdateQty: (tplId: string, skuCode: string, dayIdx: number, val: number) => void;
  onCopyPrevDay: (tplId: string, dayIdx: number) => void;
  onFillRowWeek: (tplId: string, skuCode: string) => void;
  onClearRow: (tplId: string, skuCode: string) => void;
  searchInputRef: React.RefObject<HTMLInputElement>;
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
  onUpdateQty,
  onCopyPrevDay,
  onFillRowWeek,
  onClearRow,
  searchInputRef,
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

  const allowDigitsOnlyKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const navKeys = ['Backspace', 'Delete', 'Tab', 'Escape', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'];
    if (navKeys.includes(e.key)) return;
    if (!/^[0-9]$/.test(e.key)) {
      e.preventDefault();
    }
  };

  const handleCellKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, rowIdx: number, colIdx: number) => {
    const move = (r: number, c: number) => {
      const target = document.querySelector<HTMLInputElement>(`input[data-cell="${r}-${c}"]`);
      if (target) {
        target.focus();
        target.select();
      }
    };
    if (e.key === 'ArrowDown' || e.key === 'Enter') {
      e.preventDefault();
      move(rowIdx + 1, colIdx);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      move(rowIdx - 1, colIdx);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      move(rowIdx, colIdx + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      move(rowIdx, colIdx - 1);
    } else {
      allowDigitsOnlyKeyDown(e);
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-1.5 view-animate">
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
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <div className="inline-flex h-8 rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 p-0.5 gap-0.5">
                <button
                  type="button"
                  onClick={onToggleGroup}
                  className={`h-full px-2.5 rounded-md text-xs font-medium transition ${showGroup ? 'bg-white dark:bg-teal-700 text-teal-800 dark:text-white shadow-sm' : 'text-zinc-500'}`}
                >
                  Group
                </button>
                <button
                  type="button"
                  onClick={onToggleNote}
                  className={`h-full px-2.5 rounded-md text-xs font-medium transition ${showNote ? 'bg-white dark:bg-teal-700 text-teal-800 dark:text-white shadow-sm' : 'text-zinc-500'}`}
                >
                  Promo/Note
                </button>
              </div>
              <button type="button" onClick={onOpenPresets} className="h-8 px-2.5 rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-zinc-50 dark:hover:bg-slate-800 text-xs font-medium inline-flex items-center gap-1.5">
                <Bookmark className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" /> ชุดสั่ง (Presets)
              </button>
              <button type="button" onClick={onOpenPar} className="h-8 px-2.5 rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-zinc-50 dark:hover:bg-slate-800 text-xs font-medium inline-flex items-center gap-1.5">
                <Calculator className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" /> คำนวณ Par
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div className="bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 shadow-soft shrink-0 flex flex-wrap xl:flex-nowrap items-center gap-1.5 justify-between">
        <div className="flex flex-wrap xl:flex-nowrap items-center gap-2 flex-1 min-w-0">
          <div className="relative flex-1 min-w-[180px] max-w-[280px]">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              type="text"
              placeholder="ค้นหา SKU / ชื่อ..."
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
          <label className="inline-flex items-center gap-1.5 h-9 px-2.5 text-xs font-medium text-sky-800 dark:text-sky-300 cursor-pointer select-none whitespace-nowrap rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/30">
            <input type="checkbox" checked={globalSearch} onChange={(e) => { setGlobalSearch(e.target.checked); setPage(1); }} className="rounded accent-sky-600" />
            ทุก Template
          </label>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setViewMode((m) => (m === 'table' ? 'cards' : 'table'))}
            title="สลับมุมมองตาราง / การ์ดมือถือ"
            className="h-9 px-2.5 rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap"
          >
            {viewMode === 'cards' ? <Table2 className="w-3.5 h-3.5" /> : <LayoutGrid className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{viewMode === 'cards' ? 'ตาราง' : 'การ์ด'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenHistory}
            title="ประวัติเวอร์ชันร่าง (Snapshots)"
            className="h-9 px-2.5 rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap"
          >
            <History className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">ประวัติ</span>
          </button>
          <button type="button" onClick={onToggleCompact} className="h-9 px-2.5 rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap">
            {compactMode ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{compactMode ? 'แสดงแถบ' : 'Compact'}</span>
          </button>
          <div className="inline-flex h-9 rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 overflow-hidden">
            <button type="button" disabled={!canUndo} onClick={onUndo} title="Undo (Ctrl+Z)" className="w-9 h-full inline-flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-slate-800 disabled:opacity-35 border-r border-zinc-200 dark:border-slate-700">
              <Undo2 className="w-4 h-4" />
            </button>
            <button type="button" disabled={!canRedo} onClick={onRedo} title="Redo (Ctrl+Y)" className="w-9 h-full inline-flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-slate-800 disabled:opacity-35">
              <Redo2 className="w-4 h-4" />
            </button>
          </div>
          <button type="button" onClick={onAutoRound} className="h-9 px-2.5 rounded-lg border border-zinc-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-zinc-50 dark:hover:bg-slate-800 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap">
            <Wand2 className="w-3.5 h-3.5" /> ปัด Multiple
          </button>
          <button type="button" onClick={onClearTemplate} className="h-9 px-2.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-700 dark:text-rose-300 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap">
            <Eraser className="w-3.5 h-3.5" /> ล้างจำนวน
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 min-h-[260px] flex flex-col bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-xl shadow-soft overflow-hidden">
        {viewMode === 'cards' ? (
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
                          onClick={() => onUpdateQty(tpl.id, it.c, safeDay, Math.max(0, qty - step))}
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
                          onKeyDown={allowDigitsOnlyKeyDown}
                          onChange={(e) => onUpdateQty(tpl.id, it.c, safeDay, sanitizeDigits(e.target.value))}
                          className={`qty-input h-9 text-sm font-semibold ${cellBad ? 'invalid-mult' : qty > 0 ? 'has-value' : ''}`}
                        />
                        <button
                          type="button"
                          onClick={() => onUpdateQty(tpl.id, it.c, safeDay, qty + step)}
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
        <div className="flex-1 min-h-0 overflow-auto scrollbar-thin">
          <table className="w-full text-sm border-collapse min-w-[960px]">
            <thead className="sticky top-0 z-20 bg-zinc-50 dark:bg-slate-900 border-b border-zinc-200 dark:border-slate-800">
              <tr className="bg-zinc-100 dark:bg-slate-800 text-[11px] text-zinc-500 dark:text-slate-400 border-b border-zinc-200 dark:border-slate-700">
                <th className="sticky-col-1 bg-zinc-100 dark:bg-slate-800 px-1.5 py-1 text-center w-[44px]">#</th>
                <th className="sticky-col-2 bg-zinc-100 dark:bg-slate-800 px-2.5 py-1 text-left min-w-[200px]">SO Number →</th>
                {showGroup && <th className="px-2 py-1.5" />}
                {showNote && <th className="px-2 py-1.5" />}
                <th className="px-2 py-1.5" />
                {headerTpl.days.map((d, idx) => (
                  <th key={idx} className="px-1.5 py-1 text-center">
                    <span
                      title="SO Number ถูกล็อกไม่ให้แก้ไข"
                      className="inline-block w-[78px] truncate text-center text-[10px] font-mono text-zinc-600 dark:text-slate-300 bg-zinc-200/60 dark:bg-slate-900/70 border border-zinc-200 dark:border-slate-700 rounded px-1.5 py-0.5 select-all cursor-default"
                    >
                      {d.so || '—'}
                    </span>
                  </th>
                ))}
                <th className="sticky-col-right bg-zinc-100 dark:bg-slate-800 px-2 py-1.5" />
                <th className="px-2 py-1.5" />
              </tr>
              <tr className="bg-zinc-50 dark:bg-slate-900 text-[11px] font-semibold text-zinc-700 dark:text-zinc-200">
                <th className="sticky-col-1 bg-zinc-50 dark:bg-slate-900 px-1.5 py-1.5 text-center w-[44px]">Line</th>
                <th className="sticky-col-2 bg-zinc-50 dark:bg-slate-900 px-2.5 py-1.5 text-left min-w-[200px]">รหัส / ชื่อสินค้า</th>
                {showGroup && <th className="px-2 py-2 text-left">Group</th>}
                {showNote && <th className="px-2 py-2 text-left min-w-[140px]">Promo / Note</th>}
                <th className="px-2 py-2 text-right">Mult</th>
                {headerTpl.days.map((d, idx) => (
                  <th key={idx} className="px-1.5 py-2 text-center whitespace-nowrap">
                    <div className="inline-flex flex-col items-center gap-0.5">
                      <span className="tabular-nums">{d.date ? d.date.slice(0, 5) : `D${idx + 1}`}</span>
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
                  </th>
                ))}
                <th className="sticky-col-right bg-zinc-50 dark:bg-slate-900 px-3 py-2 text-right border-l border-zinc-200 dark:border-slate-700">รวม</th>
                <th className="px-2 py-2 text-center">ด่วน</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-slate-800/80">
              {slice.map(({ tpl, it }, rowIdx) => {
                const total = itemTotal(it);
                const bad = itemHasInvalidMult(it);
                return (
                  <tr
                    key={`${tpl.id}-${it.c}`}
                    className={`bg-white dark:bg-[#131b26] hover:bg-zinc-50 dark:hover:bg-slate-800/40 ${bad ? 'bg-amber-50/40 dark:bg-amber-950/10' : ''}`}
                  >
                    <td className="sticky-col-1 px-1.5 py-1 text-center text-[11px] text-zinc-400 tabular-nums">{it.l}</td>
                    <td className="sticky-col-2 px-2.5 py-1 min-w-[200px]">
                      <div className="flex items-center gap-1.5">
                        {isGlobal && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-900/50 text-sky-800 dark:text-sky-300">
                            {tpl.id}
                          </span>
                        )}
                        <span className="font-mono text-[11px] text-zinc-500 dark:text-slate-400">{it.c}</span>
                      </div>
                      <div className="text-xs font-medium text-zinc-800 dark:text-zinc-100 leading-snug">{it.d}</div>
                    </td>
                    {showGroup && <td className="px-2 py-2 text-xs text-zinc-500 dark:text-slate-400 whitespace-nowrap">{it.g}</td>}
                    {showNote && (
                      <td className="px-2 py-1 min-w-[130px]">
                        {it.p && <div className="text-[10px] text-amber-700 dark:text-amber-400 font-medium truncate max-w-[160px]" title={it.p}>{it.p}</div>}
                        <div className="text-[11px] text-zinc-500 dark:text-slate-400 truncate max-w-[160px]" title={it.n || ''}>
                          {it.n || (it.p ? '' : '—')}
                        </div>
                      </td>
                    )}
                    <td className="px-2 py-2 text-right text-xs text-zinc-500 tabular-nums">{it.m}</td>
                    {headerTpl.days.map((_, colIdx) => {
                      if (colIdx >= tpl.days.length) {
                        return <td key={colIdx} className="px-1.5 py-2 text-center text-zinc-300">—</td>;
                      }
                      const v = Number(it.q[colIdx]) || 0;
                      const cellBad = v > 0 && it.m > 1 && v % it.m !== 0;
                      return (
                        <td key={colIdx} className="px-1 py-1 text-center">
                          <input
                            data-cell={`${rowIdx}-${colIdx}`}
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            autoComplete="off"
                            value={v === 0 ? '' : String(v)}
                            placeholder="0"
                            onKeyDown={(e) => handleCellKeyDown(e, rowIdx, colIdx)}
                            onChange={(e) => onUpdateQty(tpl.id, it.c, colIdx, sanitizeDigits(e.target.value))}
                            className={`qty-input ${cellBad ? 'invalid-mult' : v > 0 ? 'has-value' : ''}`}
                          />
                        </td>
                      );
                    })}
                    <td className={`sticky-col-right px-3 py-2 text-right tabular-nums font-bold border-l border-zinc-200 dark:border-slate-700 ${total > 0 ? 'text-teal-700 dark:text-teal-400' : 'text-zinc-300 dark:text-slate-600'}`}>
                      {total.toLocaleString()}
                    </td>
                    <td className="px-2 py-2 text-center whitespace-nowrap">
                      <button type="button" onClick={() => onFillRowWeek(tpl.id, it.c)} title="เติมยอดวันแรกให้ครบสัปดาห์" className="text-[11px] px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-slate-800 hover:bg-teal-100 dark:hover:bg-teal-900/50 text-zinc-700 dark:text-zinc-300 mr-1">
                        ทุกวัน
                      </button>
                      <button type="button" onClick={() => onClearRow(tpl.id, it.c)} title="ล้างแถวนี้" className="text-[11px] px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-slate-800 hover:bg-rose-100 dark:hover:bg-rose-950/50 text-rose-600">
                        ×
                      </button>
                    </td>
                  </tr>
                );
              })}
              {slice.length === 0 && (
                <tr>
                  <td colSpan={6 + headerTpl.days.length + (showGroup ? 1 : 0) + (showNote ? 1 : 0)} className="px-4 py-12 text-center text-sm text-zinc-400">
                    ไม่พบรายการที่ตรงกับเงื่อนไขการค้นหา
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot className="sticky bottom-0 z-10 bg-teal-50 dark:bg-[#13202a] text-teal-950 dark:text-teal-50 border-t-2 border-teal-200 dark:border-teal-800/80 text-xs font-semibold">
              <tr>
                <td className="sticky-col-1 bg-teal-50 dark:bg-[#13202a] px-2 py-2.5" />
                <td className="sticky-col-2 bg-teal-50 dark:bg-[#13202a] px-2.5 py-2">รวมตามตัวกรอง ({filteredEntries.length} รายการ)</td>
                {showGroup && <td className="bg-teal-50 dark:bg-[#13202a]" />}
                {showNote && <td className="bg-teal-50 dark:bg-[#13202a]" />}
                <td className="bg-teal-50 dark:bg-[#13202a]" />
                {footerTotals.byDay.map((v, idx) => (
                  <td key={idx} className="bg-teal-50 dark:bg-[#13202a] px-2 py-2.5 text-right tabular-nums text-teal-900 dark:text-teal-100">{v.toLocaleString()}</td>
                ))}
                <td className="sticky-col-right bg-teal-100 dark:bg-teal-950 px-3 py-2.5 text-right tabular-nums border-l border-teal-200 dark:border-teal-800 text-teal-900 dark:text-teal-300 text-sm font-bold">
                  {footerTotals.grand.toLocaleString()}
                </td>
                <td className="bg-teal-50 dark:bg-[#13202a]" />
              </tr>
            </tfoot>
          </table>
        </div>
        )}

        {/* Pagination */}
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
      </div>
    </div>
  );
}
