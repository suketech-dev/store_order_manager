import { Bookmark, Calculator, HelpCircle, History } from 'lucide-react';

export interface SecoUtilityRailProps {
  onOpenHelp: () => void;
  onOpenPresets: () => void;
  onOpenPar: () => void;
  onOpenHistory: () => void;
  cmdMode?: boolean;
  helpActive?: boolean;
}

export function SecoUtilityRail({
  onOpenHelp,
  onOpenPresets,
  onOpenPar,
  onOpenHistory,
  cmdMode = false,
  helpActive = false,
}: SecoUtilityRailProps) {
  const items = [
    ...(cmdMode
      ? [{ label: 'Ref', icon: HelpCircle, onClick: onOpenHelp, active: helpActive, title: 'Command reference (?)' }]
      : []),
    { label: 'Preset', icon: Bookmark, onClick: onOpenPresets, active: false, title: 'Order presets (PR)' },
    { label: 'Par', icon: Calculator, onClick: onOpenPar, active: false, title: 'Par stock targets (PA)' },
    { label: 'Hist', icon: History, onClick: onOpenHistory, active: false, title: 'Saved snapshots (HI)' },
  ];

  return (
    <aside
      aria-label="Utility tools"
      className={`w-12 py-2.5 border-l flex flex-col items-center gap-1.5 shrink-0 select-none ${
        cmdMode ? 'bg-[#111317] border-[#30363d]' : 'bg-[#ffffff] border-[#e5e5e5]'
      }`}
    >
      {items.map(({ label, icon: Icon, onClick, active, title }) => (
        <button
          key={label}
          type="button"
          onClick={onClick}
          title={title}
          aria-label={title}
          aria-pressed={active || undefined}
          className={`w-10 py-2 rounded-lg flex flex-col items-center gap-1 text-[11px] font-medium transition ${
            active
              ? cmdMode
                ? 'bg-[#4495d4]/25 text-[#f1f5f9] font-semibold ring-1 ring-[#4495d4]'
                : 'bg-[#4495d4]/20 text-[#111827] font-semibold ring-1 ring-[#4495d4]'
              : cmdMode
                ? 'text-[#94a3b8] hover:bg-[#1c2128] hover:text-[#f1f5f9]'
                : 'text-[#111827]/75 hover:bg-[#e5e5e5]/70 hover:text-[#111827]'
          }`}
        >
          <Icon className="w-4 h-4" />
          <span className="leading-none">{label}</span>
        </button>
      ))}
    </aside>
  );
}
