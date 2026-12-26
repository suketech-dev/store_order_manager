import { Bookmark, Calculator, Columns2, HelpCircle, History } from 'lucide-react';

export interface SecoUtilityRailProps {
  onOpenHelp: () => void;
  onOpenPresets: () => void;
  onOpenPar: () => void;
  onOpenHistory: () => void;
  onToggleSplit: () => void;
  splitActive?: boolean;
  cmdMode?: boolean;
}

/**
 * SECO Release 29.4 right-side docked utility rail (compact 48px).
 * Pure-black text-only (0 icons) when cmdMode is active.
 */
export function SecoUtilityRail({
  onOpenHelp,
  onOpenPresets,
  onOpenPar,
  onOpenHistory,
  onToggleSplit,
  splitActive = false,
  cmdMode = false,
}: SecoUtilityRailProps) {
  const items = [
    { label: 'Ref', short: 'REF', icon: HelpCircle, onClick: onOpenHelp, active: false },
    { label: 'Split', short: 'SPLT', icon: Columns2, onClick: onToggleSplit, active: splitActive },
    { label: 'Presets', short: 'PRST', icon: Bookmark, onClick: onOpenPresets, active: false },
    { label: 'Par', short: 'PAR', icon: Calculator, onClick: onOpenPar, active: false },
    { label: 'History', short: 'HIST', icon: History, onClick: onOpenHistory, active: false },
  ];

  return (
    <aside
      aria-label="Utility tools"
      className={`w-12 py-2 flex flex-col items-center gap-1 shrink-0 select-none border-l ${
        cmdMode
          ? 'bg-[#000000] border-[#262626] font-mono'
          : 'bg-[#ffffff] border-[#e5e5e5]'
      }`}
    >
      {items.map(({ label, short, icon: Icon, onClick, active }) => (
        <button
          key={label}
          type="button"
          onClick={onClick}
          title={label}
          aria-label={label}
          className={
            cmdMode
              ? `w-10 py-2 flex flex-col items-center text-[11px] leading-none transition ${
                  active ? 'text-[#5b9e4d] font-bold' : 'text-[#a1a1a1] hover:text-white'
                }`
              : `w-10 py-1.5 rounded-lg flex flex-col items-center gap-1 text-[11px] font-medium transition ${
                  active
                    ? 'bg-[#4495d4]/15 text-[#111827] font-semibold'
                    : 'text-[#111827]/75 hover:bg-[#e5e5e5]/60 hover:text-[#111827]'
                }`
          }
        >
          {cmdMode ? (
            <span className="leading-none">{short}</span>
          ) : (
            <>
              <Icon className="w-3.5 h-3.5" />
              <span className="leading-none">{label === 'Presets' ? 'Preset' : label === 'History' ? 'Hist' : label}</span>
            </>
          )}
        </button>
      ))}
    </aside>
  );
}
