import {
  Bookmark,
  Calculator,
  ChevronDown,
  Eraser,
  History,
  LayoutGrid,
  Layers,
  Lock,
  Maximize2,
  Minimize2,
  Redo2,
  Search,
  SlidersHorizontal,
  Table2,
  Terminal,
  Undo2,
  Wand2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { OrderTemplate } from '../../types/order';
import { itemTotal } from '../../utils/orderMath';

interface MatrixToolbarProps {
  sortedTemplates: OrderTemplate[];
  activeTemplate: OrderTemplate;
  onSelectTemplate: (id: string) => void;
  compactMode: boolean;
  onToggleCompact: () => void;
  showGroup: boolean;
  showNote: boolean;
  onToggleGroup: () => void;
  onToggleNote: () => void;
  orderedSkus: number;
  totalUnits: number;
  search: string;
  onSearchChange: (value: string) => void;
  groupFilter: string;
  groups: string[];
  onGroupFilterChange: (value: string) => void;
  onlyOrdered: boolean;
  onOnlyOrderedChange: (checked: boolean) => void;
  onlyInvalid: boolean;
  onOnlyInvalidChange: (checked: boolean) => void;
  invalidCount: number;
  globalSearch: boolean;
  onGlobalSearchChange: (checked: boolean) => void;
  viewMode: 'table' | 'cards';
  onToggleViewMode: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onAutoRound: () => void;
  onClearTemplate: () => void;
  onOpenPresets: () => void;
  onOpenPar: () => void;
  onOpenHistory: () => void;
  commandPaletteEnabled: boolean;
  commandOpen: boolean;
  onOpenCommandPalette: () => void;
  modLabel: string;
  searchInputRef: React.RefObject<HTMLInputElement>;
  onFocusFirstCell: () => void;
}

export function MatrixToolbar({
  sortedTemplates,
  activeTemplate,
  onSelectTemplate,
  compactMode,
  onToggleCompact,
  showGroup,
  showNote,
  onToggleGroup,
  onToggleNote,
  orderedSkus,
  totalUnits,
  search,
  onSearchChange,
  groupFilter,
  groups,
  onGroupFilterChange,
  onlyOrdered,
  onOnlyOrderedChange,
  onlyInvalid,
  onOnlyInvalidChange,
  invalidCount,
  globalSearch,
  onGlobalSearchChange,
  viewMode,
  onToggleViewMode,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onAutoRound,
  onClearTemplate,
  onOpenPresets,
  onOpenPar,
  onOpenHistory,
  commandPaletteEnabled,
  commandOpen,
  onOpenCommandPalette,
  modLabel,
  searchInputRef,
  onFocusFirstCell,
}: MatrixToolbarProps) {
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const toolsMenuRef = useRef<HTMLDivElement>(null);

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

  return (
    <>
      {!compactMode && (
        <div className="bg-white dark:bg-[#0a0a0a] border border-zinc-200 dark:border-[#262626] rounded-xl px-2.5 py-1.5 shadow-soft shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
            <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-[#8a8a8a] flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" /> เลือก Template (ExportSO)
              <span className="ml-1 inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 font-mono normal-case tracking-normal">
                <Lock className="w-2.5 h-2.5" /> D365FO Lock · แก้ได้เฉพาะ Qty
              </span>
            </div>
            <div className="text-xs text-zinc-500 dark:text-[#8a8a8a] tabular-nums">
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
                    onClick={() => onSelectTemplate(t.id)}
                    className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition flex items-center gap-1.5 ${
                      active
                        ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-black dark:border-white font-semibold'
                        : 'bg-zinc-50 dark:bg-[#111111] hover:bg-zinc-100 dark:hover:bg-[#1a1a1a] text-zinc-800 dark:text-zinc-200 border-zinc-200 dark:border-[#262626]'
                    }`}
                  >
                    <span>{t.id}</span>
                    <span
                      className={`text-[11px] px-1.5 py-0.5 rounded-full tabular-nums ${
                        active
                          ? 'bg-white/15 text-white dark:bg-black/15 dark:text-black'
                          : 'bg-white dark:bg-[#1a1a1a] text-zinc-500 border border-zinc-200 dark:border-[#262626]'
                      }`}
                    >
                      {t.items.length} SKU
                    </span>
                    {ord > 0 && (
                      <span
                        className={`text-[11px] px-1.5 py-0.5 rounded-full tabular-nums font-semibold ${
                          active ? 'bg-emerald-400 text-black font-bold' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                        }`}
                      >
                        {units.toLocaleString()}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <div className="inline-flex h-7 rounded-lg border border-zinc-200 dark:border-[#262626] bg-zinc-50 dark:bg-[#111111] p-0.5 gap-0.5">
                <button
                  type="button"
                  onClick={onToggleGroup}
                  className={`h-full px-2 rounded-md text-xs font-medium transition ${
                    showGroup ? 'bg-[#1f1f1f] text-[#ededed] border border-[#3f3f46]' : 'text-[#737373] hover:text-[#a1a1a1] border border-transparent'
                  }`}
                >
                  Group
                </button>
                <button
                  type="button"
                  onClick={onToggleNote}
                  className={`h-full px-2 rounded-md text-xs font-medium transition ${
                    showNote ? 'bg-[#1f1f1f] text-[#ededed] border border-[#3f3f46]' : 'text-[#737373] hover:text-[#a1a1a1] border border-transparent'
                  }`}
                >
                  Promo/Note
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Streamlined Toolbar (secondary tools grouped under เครื่องมือ ▾) */}
      <div className="bg-white dark:bg-[#0a0a0a] border border-zinc-200 dark:border-[#262626] rounded-xl px-2.5 py-1.5 shadow-soft shrink-0 flex flex-wrap 2xl:flex-nowrap items-center gap-1.5 justify-between">
        <div className="flex flex-wrap 2xl:flex-nowrap items-center gap-2 flex-1 min-w-0">
          <div className="relative flex-1 min-w-[180px] max-w-[280px]">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) return;
                if (e.key === 'Enter') {
                  e.preventDefault();
                  onFocusFirstCell();
                } else if (e.key === 'Escape') {
                  e.currentTarget.blur();
                }
              }}
              type="text"
              placeholder="ค้นหา SKU / ชื่อ... (กด /)"
              className="w-full h-9 pl-8 pr-2.5 text-xs sm:text-sm border border-zinc-200 dark:border-[#262626] rounded-lg bg-white dark:bg-[#111111] focus:outline-none focus:ring-2 focus:ring-zinc-500/20 focus:border-zinc-900 dark:focus:border-white"
            />
          </div>
          <select
            value={groupFilter}
            onChange={(e) => onGroupFilterChange(e.target.value)}
            className="h-9 px-2.5 text-xs sm:text-sm border border-zinc-200 dark:border-[#262626] rounded-lg bg-white dark:bg-[#111111] max-w-[180px]"
          >
            <option value="">ทุกกลุ่มสินค้า ({groups.length})</option>
            {groups.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <label className="inline-flex items-center gap-1.5 h-9 px-2.5 text-xs font-medium cursor-pointer select-none whitespace-nowrap rounded-lg border border-zinc-200 dark:border-[#262626] bg-zinc-50 dark:bg-[#111111]">
            <input
              type="checkbox"
              checked={onlyOrdered}
              onChange={(e) => onOnlyOrderedChange(e.target.checked)}
              className="rounded accent-zinc-900 dark:accent-white"
            />
            เฉพาะที่สั่ง
          </label>
          <label className="inline-flex items-center gap-1.5 h-9 px-2.5 text-xs font-medium text-amber-800 dark:text-amber-300 cursor-pointer select-none whitespace-nowrap rounded-lg border border-dashed border-amber-300 dark:border-amber-500/40 bg-amber-50/70 dark:bg-amber-500/10">
            <input
              type="checkbox"
              checked={onlyInvalid}
              onChange={(e) => onOnlyInvalidChange(e.target.checked)}
              className="rounded accent-zinc-900 dark:accent-white"
            />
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
                  ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-black shadow-sm'
                  : 'border-sky-300 dark:border-sky-500/40 bg-sky-50 dark:bg-sky-500/10 hover:bg-sky-100 dark:hover:bg-sky-500/20 text-sky-800 dark:text-sky-300'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">คำสั่ง</span>
              <kbd
                className={`text-[10px] font-mono px-1 py-0.5 rounded border ${
                  commandOpen
                    ? 'bg-white/20 text-white border-white/30 dark:bg-black/15 dark:text-black dark:border-black/20'
                    : 'bg-white/80 dark:bg-[#111111] border-zinc-300 dark:border-[#333333]'
                }`}
              >
                {modLabel}K
              </kbd>
            </button>
          )}
          <div className="inline-flex h-9 rounded-lg border border-zinc-200 dark:border-[#262626] bg-zinc-50 dark:bg-[#111111] overflow-hidden">
            <button
              type="button"
              disabled={!canUndo}
              onClick={onUndo}
              title={`Undo (${modLabel}+Z)`}
              className="w-9 h-full inline-flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-[#1a1a1a] disabled:opacity-35 border-r border-zinc-200 dark:border-[#262626]"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={!canRedo}
              onClick={onRedo}
              title={`Redo (${modLabel}+Shift+Z)`}
              className="w-9 h-full inline-flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-[#1a1a1a] disabled:opacity-35"
            >
              <Redo2 className="w-4 h-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={onAutoRound}
            className="h-9 px-2.5 rounded-lg border border-zinc-300 dark:border-[#262626] bg-white dark:bg-[#111111] hover:bg-zinc-50 dark:hover:bg-[#1a1a1a] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Wand2 className="w-3.5 h-3.5" /> ปัด Multiple
          </button>
          <button
            type="button"
            onClick={onClearTemplate}
            className="h-9 px-2.5 rounded-lg border border-rose-200 dark:border-rose-500/35 bg-rose-50/70 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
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
                  ? 'border-zinc-900 dark:border-white bg-zinc-100 dark:bg-[#171717] text-zinc-900 dark:text-white'
                  : 'border-zinc-200 dark:border-[#262626] bg-zinc-50 dark:bg-[#111111] hover:bg-zinc-100 dark:hover:bg-[#1a1a1a] text-zinc-700 dark:text-zinc-200'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">เครื่องมือ</span>
              <ChevronDown className="w-3 h-3 opacity-70" />
            </button>
            {toolsMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-56 rounded-xl border border-zinc-200 dark:border-[#262626] bg-white dark:bg-[#111111] shadow-xl z-40 py-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    onOpenPresets();
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-zinc-100 dark:hover:bg-[#1a1a1a] flex items-center gap-2 text-zinc-800 dark:text-zinc-200"
                >
                  <Bookmark className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> ชุดสั่ง (Presets)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    onOpenPar();
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-zinc-100 dark:hover:bg-[#1a1a1a] flex items-center gap-2 text-zinc-800 dark:text-zinc-200"
                >
                  <Calculator className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> คำนวณ Par Level
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    onOpenHistory();
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-zinc-100 dark:hover:bg-[#1a1a1a] flex items-center gap-2 text-zinc-800 dark:text-zinc-200"
                >
                  <History className="w-3.5 h-3.5 text-zinc-500" /> ประวัติเวอร์ชัน (Snapshots)
                </button>
                <div className="my-1 border-t border-zinc-100 dark:border-[#262626]" />
                <label className="w-full px-3 py-2 hover:bg-zinc-100 dark:hover:bg-[#1a1a1a] flex items-center justify-between gap-2 cursor-pointer text-zinc-800 dark:text-zinc-200">
                  <span>ค้นหาข้ามทุก Template</span>
                  <input
                    type="checkbox"
                    checked={globalSearch}
                    onChange={(e) => onGlobalSearchChange(e.target.checked)}
                    className="rounded accent-zinc-900 dark:accent-white"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    onToggleViewMode();
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-zinc-100 dark:hover:bg-[#1a1a1a] flex items-center gap-2 text-zinc-800 dark:text-zinc-200"
                >
                  {viewMode === 'cards' ? <Table2 className="w-3.5 h-3.5" /> : <LayoutGrid className="w-3.5 h-3.5" />}
                  {viewMode === 'cards' ? 'สลับเป็นมุมมองตาราง' : 'สลับเป็นมุมมองการ์ด'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    onToggleCompact();
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-zinc-100 dark:hover:bg-[#1a1a1a] flex items-center gap-2 text-zinc-800 dark:text-zinc-200"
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
  );
}
