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
    <div className="shrink-0 bg-[#000000] border-b border-[#1f1f1f] -mx-3 sm:-mx-4 px-3 sm:px-4">
      {/* Vercel-style Underline Template Tabs */}
      {!compactMode && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1a1a1a]">
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
            {sortedTemplates.map((t) => {
              const active = t.id === activeTemplate.id;
              const ord = t.items.filter((it) => itemTotal(it) > 0).length;
              const units = t.items.reduce((s, it) => s + itemTotal(it), 0);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectTemplate(t.id)}
                  className={`h-9 px-2.5 text-xs transition-colors inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 ${
                    active
                      ? 'border-white text-white font-medium'
                      : 'border-transparent text-[#888888] hover:text-[#ededed]'
                  }`}
                >
                  <span className="font-mono">{t.id}</span>
                  <span className="text-[11px] font-mono tabular-nums text-[#525252]">
                    {t.items.length}
                  </span>
                  {ord > 0 && (
                    <span className="text-[11px] font-mono font-medium tabular-nums text-emerald-400">
                      {units.toLocaleString()}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 py-1 text-[11px]">
            <span title={`File: ${activeTemplate.file}`} className="hidden lg:inline text-[#666666] font-mono tabular-nums">
              {activeTemplate.days.length}d · {orderedSkus}/{activeTemplate.items.length} · {totalUnits.toLocaleString()}u
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-mono text-[#888888]">
              <Lock className="w-2.5 h-2.5 text-amber-400" /> QTY ONLY
            </span>
            <div className="inline-flex items-center gap-0.5">
              <button
                type="button"
                onClick={onToggleGroup}
                className={`px-2 py-0.5 rounded text-[11px] transition-colors ${
                  showGroup ? 'bg-[#1a1a1a] text-white font-medium' : 'text-[#666666] hover:text-[#d4d4d4]'
                }`}
              >
                Group
              </button>
              <button
                type="button"
                onClick={onToggleNote}
                className={`px-2 py-0.5 rounded text-[11px] transition-colors ${
                  showNote ? 'bg-[#1a1a1a] text-white font-medium' : 'text-[#666666] hover:text-[#d4d4d4]'
                }`}
              >
                Promo/Note
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clean Geist Filter & Command Row */}
      <div className="py-2 flex flex-wrap 2xl:flex-nowrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-0">
          <div className="relative flex-1 min-w-[180px] max-w-[260px]">
            <Search className="w-3.5 h-3.5 text-[#666666] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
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
              placeholder="Search SKU or name..."
              className="w-full h-8 pl-8 pr-7 text-xs rounded-md bg-[#0a0a0a] border border-[#242424] text-white placeholder-[#525252] focus:outline-none focus:border-[#525252] transition-colors"
            />
            <span className="hidden sm:inline-block absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-mono text-[#525252] pointer-events-none">
              /
            </span>
          </div>

          <select
            value={groupFilter}
            onChange={(e) => onGroupFilterChange(e.target.value)}
            className="h-8 px-2.5 text-xs rounded-md bg-[#0a0a0a] border border-[#242424] text-[#ededed] max-w-[170px] focus:outline-none focus:border-[#525252] transition-colors"
          >
            <option value="">All Groups ({groups.length})</option>
            {groups.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-1.5 text-xs text-[#888888] hover:text-white cursor-pointer select-none whitespace-nowrap transition-colors">
            <input
              type="checkbox"
              checked={onlyOrdered}
              onChange={(e) => onOnlyOrderedChange(e.target.checked)}
              className="rounded accent-white"
            />
            Ordered Only
          </label>

          <label className="inline-flex items-center gap-1.5 text-xs text-[#888888] hover:text-amber-300 cursor-pointer select-none whitespace-nowrap transition-colors">
            <input
              type="checkbox"
              checked={onlyInvalid}
              onChange={(e) => onOnlyInvalidChange(e.target.checked)}
              className="rounded accent-amber-400"
            />
            Invalid Mult
            <span className={`font-mono text-[11px] tabular-nums ${invalidCount > 0 ? 'text-amber-300 font-semibold' : 'text-[#525252]'}`}>
              ({invalidCount})
            </span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            title={`Undo (${modLabel}+Z)`}
            className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[#888888] hover:text-white hover:bg-[#141414] disabled:opacity-25 transition-colors"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={onRedo}
            title={`Redo (${modLabel}+Shift+Z)`}
            className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[#888888] hover:text-white hover:bg-[#141414] disabled:opacity-25 transition-colors"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onAutoRound}
            className="h-8 px-2.5 rounded-md border border-[#242424] bg-[#0a0a0a] hover:bg-[#141414] hover:border-[#383838] text-[#ededed] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <Wand2 className="w-3.5 h-3.5 text-[#a1a1a1]" /> Round Mult
          </button>

          <button
            type="button"
            onClick={onClearTemplate}
            className="h-8 px-2.5 rounded-md border border-[#242424] bg-[#0a0a0a] hover:bg-[#1a0f0f] hover:border-rose-500/40 text-[#a1a1a1] hover:text-rose-300 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <Eraser className="w-3.5 h-3.5" /> Clear Qty
          </button>

          <div ref={toolsMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setToolsMenuOpen((o) => !o)}
              aria-expanded={toolsMenuOpen}
              className={`h-8 px-2.5 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                toolsMenuOpen || globalSearch
                  ? 'border-[#444444] bg-[#141414] text-white'
                  : 'border-[#242424] bg-[#0a0a0a] hover:bg-[#141414] text-[#ededed]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Tools</span>
              <ChevronDown className="w-3 h-3 opacity-60" />
            </button>
            {toolsMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-52 rounded-lg border border-[#262626] bg-[#0a0a0a] shadow-2xl z-40 py-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    onOpenPresets();
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#141414] flex items-center gap-2 text-[#ededed]"
                >
                  <Bookmark className="w-3.5 h-3.5 text-[#888888]" /> Order Presets
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    onOpenPar();
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#141414] flex items-center gap-2 text-[#ededed]"
                >
                  <Calculator className="w-3.5 h-3.5 text-[#888888]" /> Par Level Calc
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    onOpenHistory();
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#141414] flex items-center gap-2 text-[#ededed]"
                >
                  <History className="w-3.5 h-3.5 text-[#888888]" /> Version Snapshots
                </button>
                <div className="my-1 border-t border-[#1f1f1f]" />
                <label className="w-full px-3 py-2 hover:bg-[#141414] flex items-center justify-between gap-2 cursor-pointer text-[#ededed]">
                  <span>Search All Templates</span>
                  <input
                    type="checkbox"
                    checked={globalSearch}
                    onChange={(e) => onGlobalSearchChange(e.target.checked)}
                    className="rounded accent-white"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    onToggleViewMode();
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#141414] flex items-center gap-2 text-[#ededed]"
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
                  className="w-full px-3 py-2 text-left hover:bg-[#141414] flex items-center gap-2 text-[#ededed]"
                >
                  {compactMode ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
                  {compactMode ? 'Show Template Tabs' : 'Compact Mode'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
