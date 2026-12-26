import { X } from 'lucide-react';

interface SecoAppliedFilterChipsProps {
  search: string;
  groupFilter: string;
  onlyOrdered: boolean;
  onlyInvalid: boolean;
  onClearSearch: () => void;
  onClearGroup: () => void;
  onClearOrdered: () => void;
  onClearInvalid: () => void;
  onClearAll: () => void;
}

/**
 * SECO Release 29.4 applied filter chips strip (page 24).
 */
export function SecoAppliedFilterChips({
  search,
  groupFilter,
  onlyOrdered,
  onlyInvalid,
  onClearSearch,
  onClearGroup,
  onClearOrdered,
  onClearInvalid,
  onClearAll,
}: SecoAppliedFilterChipsProps) {
  const chips: Array<{ key: string; label: string; onRemove: () => void }> = [];
  if (search.trim()) {
    chips.push({ key: 'search', label: `Search: "${search.trim()}"`, onRemove: onClearSearch });
  }
  if (groupFilter) {
    chips.push({ key: 'group', label: `Group: ${groupFilter}`, onRemove: onClearGroup });
  }
  if (onlyOrdered) {
    chips.push({ key: 'ordered', label: 'Ordered Only', onRemove: onClearOrdered });
  }
  if (onlyInvalid) {
    chips.push({ key: 'invalid', label: 'Invalid Mult', onRemove: onClearInvalid });
  }

  if (chips.length === 0) return null;

  return (
    <div
      aria-label="Applied filters"
      className="px-4 py-1.5 bg-[#ffffff] border-b border-[#e5e5e5] flex flex-wrap items-center justify-between gap-2 text-[11px]"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="font-semibold text-[#111827]/70 mr-1">Applied Filters</span>
        {chips.map((chip) => (
          <button
            key={chip.key}
            type="button"
            onClick={chip.onRemove}
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#e5e5e5]/70 hover:bg-[#e5e5e5] text-[#111827] font-medium transition"
          >
            <span>{chip.label}</span>
            <X className="w-3 h-3 text-[#111827]/70" />
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={onClearAll}
        className="text-[11px] font-semibold text-[#111827] hover:underline"
      >
        Clear all
      </button>
    </div>
  );
}
