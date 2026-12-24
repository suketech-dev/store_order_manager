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
    <div className="shrink-0 bg-[#ffffff] border-b border-[#e5e5e5] -mx-3 sm:-mx-4 px-3 sm:px-4">
      {/* Vercel-style Underline Template Tabs */}
      {!compactMode && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5e5e5]">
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
                      ? 'border-[#4495d4] text-[#4495d4] font-semibold bg-[#f5f9fd]'
                      : 'border-transparent text-[#64748b] hover:text-[#111827] hover:bg-[#f7f8fa]'
                  }`}
                >
                  <span className="font-mono">{t.id}</span>
                  <span className="text-[11px] font-mono tabular-nums text-[#94a3b8]">
                    {t.items.length}
                  </span>
                  {ord > 0 && (
                    <span className="text-[11px] font-mono font-semibold tabular-nums text-[#5b9e4d]">
                      {units.toLocaleString()}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 py-1 text-[11px]">
            <span title={`File: ${activeTemplate.file}`} className="hidden lg:inline text-[#64748b] font-mono tabular-nums">
              {activeTemplate.days.length}d · {orderedSkus}/{activeTemplate.items.length} · {totalUnits.toLocaleString()}u
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-mono font-medium text-[#e37151]">
              <Lock className="w-2.5 h-2.5 text-[#e37151]" /> QTY ONLY
            </span>
            <div className="inline-flex items-center gap-0.5">
              <button
                type="button"
                onClick={onToggleGroup}
                className={`px-2 py-0.5 rounded text-[11px] transition-colors ${
                  showGroup ? 'bg-[#eef5fb] text-[#4495d4] font-semibold border border-[#4495d4]/30' : 'text-[#64748b] hover:text-[#111827] hover:bg-[#f4f6f8] border border-transparent'
                }`}
              >
                Group
              </button>
              <button
                type="button"
                onClick={onToggleNote}
                className={`px-2 py-0.5 rounded text-[11px] transition-colors ${
                  showNote ? 'bg-[#eef5fb] text-[#4495d4] font-semibold border border-[#4495d4]/30' : 'text-[#64748b] hover:text-[#111827] hover:bg-[#f4f6f8] border border-transparent'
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
            <Search className="w-3.5 h-3.5 text-[#94a3b8] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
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
              className="w-full h-8 pl-8 pr-7 text-xs rounded-md bg-[#ffffff] border border-[#e5e5e5] text-[#111827] placeholder-[#94a3b8] focus:outline-none focus:border-[#4495d4] focus:ring-2 focus:ring-[#4495d4]/20 transition-colors"
            />
            <span className="hidden sm:inline-block absolute right-2 top-1/2 -translate-y-1/2 text-[11px] font-mono text-[#94a3b8] pointer-events-none">
              /
            </span>
          </div>

          <select
            value={groupFilter}
            onChange={(e) => onGroupFilterChange(e.target.value)}
            className="h-8 px-2.5 text-xs rounded-md bg-[#ffffff] border border-[#e5e5e5] text-[#111827] max-w-[170px] focus:outline-none focus:border-[#4495d4] focus:ring-2 focus:ring-[#4495d4]/20 transition-colors"
          >
            <option value="">All Groups ({groups.length})</option>
            {groups.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-1.5 text-xs text-[#475569] hover:text-[#111827] cursor-pointer select-none whitespace-nowrap transition-colors">
            <input
              type="checkbox"
              checked={onlyOrdered}
              onChange={(e) => onOnlyOrderedChange(e.target.checked)}
              className="rounded border-[#e5e5e5] accent-[#4495d4]"
            />
            Ordered Only
          </label>

          <label className="inline-flex items-center gap-1.5 text-xs text-[#475569] hover:text-[#de5833] cursor-pointer select-none whitespace-nowrap transition-colors">
            <input
              type="checkbox"
              checked={onlyInvalid}
              onChange={(e) => onOnlyInvalidChange(e.target.checked)}
              className="rounded border-[#e5e5e5] accent-[#de5833]"
            />
            Invalid Mult
            <span className={`font-mono text-[11px] tabular-nums ${invalidCount > 0 ? 'text-[#de5833] font-semibold' : 'text-[#94a3b8]'}`}>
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
            className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[#64748b] hover:text-[#4495d4] hover:bg-[#f5f9fd] disabled:opacity-30 transition-colors"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={onRedo}
            title={`Redo (${modLabel}+Shift+Z)`}
            className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[#64748b] hover:text-[#4495d4] hover:bg-[#f5f9fd] disabled:opacity-30 transition-colors"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onAutoRound}
            className="h-8 px-2.5 rounded-md border border-[#e5e5e5] bg-[#ffffff] hover:bg-[#f5f9fd] hover:border-[#4495d4] text-[#111827] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <Wand2 className="w-3.5 h-3.5 text-[#4495d4]" /> Round Mult
          </button>

          <button
            type="button"
            onClick={onClearTemplate}
            className="h-8 px-2.5 rounded-md border border-[#e5e5e5] bg-[#ffffff] hover:bg-[#de5833]/5 hover:border-[#de5833]/50 text-[#475569] hover:text-[#de5833] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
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
                  ? 'border-[#4495d4] bg-[#eef5fb] text-[#4495d4]'
                  : 'border-[#e5e5e5] bg-[#ffffff] hover:bg-[#f5f9fd] hover:border-[#4495d4] text-[#111827]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Tools</span>
              <ChevronDown className="w-3 h-3 opacity-60" />
            </button>
            {toolsMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-52 rounded-lg border border-[#e5e5e5] bg-[#ffffff] shadow-lg z-40 py-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    onOpenPresets();
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#f5f9fd] flex items-center gap-2 text-[#111827]"
                >
                  <Bookmark className="w-3.5 h-3.5 text-[#64748b]" /> Order Presets
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    onOpenPar();
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#f5f9fd] flex items-center gap-2 text-[#111827]"
                >
                  <Calculator className="w-3.5 h-3.5 text-[#64748b]" /> Par Level Calc
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    onOpenHistory();
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#f5f9fd] flex items-center gap-2 text-[#111827]"
                >
                  <History className="w-3.5 h-3.5 text-[#64748b]" /> Version Snapshots
                </button>
                <div className="my-1 border-t border-[#e5e5e5]" />
                <label className="w-full px-3 py-2 hover:bg-[#f5f9fd] flex items-center justify-between gap-2 cursor-pointer text-[#111827]">
                  <span>Search All Templates</span>
                  <input
                    type="checkbox"
                    checked={globalSearch}
                    onChange={(e) => onGlobalSearchChange(e.target.checked)}
                    className="rounded border-[#e5e5e5] accent-[#4495d4]"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    onToggleViewMode();
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#f5f9fd] flex items-center gap-2 text-[#111827]"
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
                  className="w-full px-3 py-2 text-left hover:bg-[#f5f9fd] flex items-center gap-2 text-[#111827]"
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
