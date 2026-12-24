import {
  Bookmark,
  Calculator,
  ChevronDown,
  Eraser,
  History,
  LayoutGrid,
  Lock,
  Maximize2,
  Minimize2,
  Redo2,
  Search,
  SlidersHorizontal,
  Table2,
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
  commandPaletteEnabled?: boolean;
  commandOpen?: boolean;
  onOpenCommandPalette?: () => void;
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
    <div className="shrink-0 bg-[#0a0a0a] border-b border-[#1f1f23] -mx-3 sm:-mx-4 px-3 sm:px-4">
      {/* Strip 1: Flat Underline Template Tabs (no nested boxes) */}
      {!compactMode && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#17171a]">
          <div className="flex items-center gap-0.5 overflow-x-auto scrollbar-none">
            {sortedTemplates.map((t) => {
              const active = t.id === activeTemplate.id;
              const ord = t.items.filter((it) => itemTotal(it) > 0).length;
              const units = t.items.reduce((s, it) => s + itemTotal(it), 0);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectTemplate(t.id)}
                  className={`h-9 px-3 text-xs transition inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 ${
                    active
                      ? 'border-white text-white font-semibold'
                      : 'border-transparent text-[#737373] hover:text-[#d4d4d8]'
                  }`}
                >
                  <span>{t.id}</span>
                  <span className={`text-[11px] tabular-nums ${active ? 'text-[#a1a1a1]' : 'text-[#52525b]'}`}>
                    {t.items.length}
                  </span>
                  {ord > 0 && (
                    <span className="text-[11px] font-mono font-semibold tabular-nums text-emerald-400">
                      {units.toLocaleString()}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 py-1.5 text-[11px]">
            <span title={`File: ${activeTemplate.file}`} className="hidden lg:inline text-[#737373] font-mono tabular-nums">
              {activeTemplate.days.length}d · {orderedSkus}/{activeTemplate.items.length} SKU · {totalUnits.toLocaleString()} u
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-mono text-amber-300/90">
              <Lock className="w-2.5 h-2.5" /> QTY ONLY
            </span>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={onToggleGroup}
                className={`px-2 py-0.5 rounded text-[11px] font-medium transition ${
                  showGroup ? 'bg-[#1c1c21] text-white' : 'text-[#737373] hover:text-[#d4d4d8]'
                }`}
              >
                Group
              </button>
              <button
                type="button"
                onClick={onToggleNote}
                className={`px-2 py-0.5 rounded text-[11px] font-medium transition ${
                  showNote ? 'bg-[#1c1c21] text-white' : 'text-[#737373] hover:text-[#d4d4d8]'
                }`}
              >
                Promo/Note
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Strip 2: Clean Flat Filter & Action Bar */}
      <div className="py-2 flex flex-wrap 2xl:flex-nowrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
          <div className="relative flex-1 min-w-[180px] max-w-[260px]">
            <Search className="w-3.5 h-3.5 text-[#737373] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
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
              placeholder="Search SKU / name... (/)"
              className="w-full h-8 pl-8 pr-2.5 text-xs rounded-md bg-[#121215] text-white placeholder-[#636369] focus:outline-none focus:ring-1 focus:ring-emerald-500/70"
            />
          </div>

          <select
            value={groupFilter}
            onChange={(e) => onGroupFilterChange(e.target.value)}
            className="h-8 px-2.5 text-xs rounded-md bg-[#121215] text-[#e4e4e7] max-w-[170px] focus:outline-none focus:ring-1 focus:ring-emerald-500/70"
          >
            <option value="">All Groups ({groups.length})</option>
            {groups.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-1.5 text-xs text-[#a1a1a1] hover:text-white cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={onlyOrdered}
              onChange={(e) => onOnlyOrderedChange(e.target.checked)}
              className="rounded accent-emerald-500"
            />
            Ordered Only
          </label>

          <label className="inline-flex items-center gap-1.5 text-xs text-amber-300/90 hover:text-amber-200 cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={onlyInvalid}
              onChange={(e) => onOnlyInvalidChange(e.target.checked)}
              className="rounded accent-amber-400"
            />
            Invalid Mult (<span className="font-mono font-semibold tabular-nums">{invalidCount}</span>)
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex items-center">
            <button
              type="button"
              disabled={!canUndo}
              onClick={onUndo}
              title={`Undo (${modLabel}+Z)`}
              className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[#a1a1a1] hover:text-white hover:bg-[#17171b] disabled:opacity-30 transition"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={!canRedo}
              onClick={onRedo}
              title={`Redo (${modLabel}+Shift+Z)`}
              className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[#a1a1a1] hover:text-white hover:bg-[#17171b] disabled:opacity-30 transition"
            >
              <Redo2 className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onAutoRound}
            className="h-8 px-2.5 rounded-md bg-[#121215] hover:bg-[#1c1c21] text-[#ededed] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition"
          >
            <Wand2 className="w-3.5 h-3.5 text-emerald-400" /> Round Mult
          </button>

          <button
            type="button"
            onClick={onClearTemplate}
            className="h-8 px-2.5 rounded-md bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition"
          >
            <Eraser className="w-3.5 h-3.5" /> Clear Qty
          </button>

          <div ref={toolsMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setToolsMenuOpen((o) => !o)}
              aria-expanded={toolsMenuOpen}
              className={`h-8 px-2.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition ${
                toolsMenuOpen || globalSearch
                  ? 'bg-[#1f1f26] text-white'
                  : 'bg-[#121215] hover:bg-[#1c1c21] text-[#d4d4d8]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Tools</span>
              <ChevronDown className="w-3 h-3 opacity-70" />
            </button>
            {toolsMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-52 rounded-xl border border-[#26262b] bg-[#0f0f12] shadow-2xl z-40 py-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    onOpenPresets();
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#1a1a20] flex items-center gap-2 text-[#e4e4e7]"
                >
                  <Bookmark className="w-3.5 h-3.5 text-emerald-400" /> Order Presets
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    onOpenPar();
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#1a1a20] flex items-center gap-2 text-[#e4e4e7]"
                >
                  <Calculator className="w-3.5 h-3.5 text-emerald-400" /> Par Level Calc
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    onOpenHistory();
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#1a1a20] flex items-center gap-2 text-[#e4e4e7]"
                >
                  <History className="w-3.5 h-3.5 text-[#8a8a8a]" /> Version Snapshots
                </button>
                <div className="my-1 border-t border-[#1e1e23]" />
                <label className="w-full px-3 py-2 hover:bg-[#1a1a20] flex items-center justify-between gap-2 cursor-pointer text-[#e4e4e7]">
                  <span>Search All Templates</span>
                  <input
                    type="checkbox"
                    checked={globalSearch}
                    onChange={(e) => onGlobalSearchChange(e.target.checked)}
                    className="rounded accent-emerald-500"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    onToggleViewMode();
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#1a1a20] flex items-center gap-2 text-[#e4e4e7]"
                >
                  {viewMode === 'cards' ? <Table2 className="w-3.5 h-3.5" /> : <LayoutGrid className="w-3.5 h-3.5" />}
                  {viewMode === 'cards' ? 'Switch to Table View' : 'Switch to Card View'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    onToggleCompact();
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#1a1a20] flex items-center gap-2 text-[#e4e4e7]"
                >
                  {compactMode ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
                  {compactMode ? 'Show Template Tabs' : 'Compact Mode (Hide Tabs)'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
