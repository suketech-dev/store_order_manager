import { Bookmark, Calculator, Columns2, HelpCircle, History } from 'lucide-react';

export interface SecoUtilityRailProps {
  onOpenHelp: () => void;
  onOpenPresets: () => void;
  onOpenPar: () => void;
  onOpenHistory: () => void;
  onToggleSplit: () => void;
  splitActive?: boolean;
}

/**
 * SECO Release 29.4 right-side docked utility rail.
 */
export function SecoUtilityRail({
  onOpenHelp,
  onOpenPresets,
  onOpenPar,
  onOpenHistory,
  onToggleSplit,
  splitActive = false,
}: SecoUtilityRailProps) {
  const items = [
    { label: 'Ref', icon: HelpCircle, onClick: onOpenHelp, active: false },
    { label: 'Split', icon: Columns2, onClick: onToggleSplit, active: splitActive },
    { label: 'Presets', icon: Bookmark, onClick: onOpenPresets, active: false },
    { label: 'Par', icon: Calculator, onClick: onOpenPar, active: false },
    { label: 'History', icon: History, onClick: onOpenHistory, active: false },
  ];

  return (
    <aside
      aria-label="Utility tools"
      className="w-[var(--seco-rail-w,56px)] bg-[#ffffff] border-l border-[#e5e5e5] py-2 flex flex-col items-center gap-1 shrink-0 select-none"
    >
      {items.map(({ label, icon: Icon, onClick, active }) => (
        <button
          key={label}
          type="button"
          onClick={onClick}
          title={label}
          aria-label={label}
          className={`w-12 py-2 rounded-lg flex flex-col items-center gap-1 text-[11px] font-medium transition ${
            active
              ? 'bg-[#4495d4]/15 text-[#111827] font-semibold'
              : 'text-[#111827]/75 hover:bg-[#e5e5e5]/60 hover:text-[#111827]'
          }`}
        >
          <Icon className="w-4 h-4" />
          <span className="leading-none">{label}</span>
        </button>
      ))}
    </aside>
  );
}
