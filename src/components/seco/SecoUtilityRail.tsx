import { Bookmark, Calculator, HelpCircle, History, Table2 } from 'lucide-react';

export interface SecoUtilityRailProps {
  onOpenOrder?: () => void;
  onOpenHelp: () => void;
  onOpenPresets: () => void;
  onOpenPar: () => void;
  onOpenHistory: () => void;
  cmdMode?: boolean;
  orderActive?: boolean;
  helpActive?: boolean;
  presetsActive?: boolean;
  parActive?: boolean;
  historyActive?: boolean;
}

export function SecoUtilityRail({
  onOpenOrder,
  onOpenHelp,
  onOpenPresets,
  onOpenPar,
  onOpenHistory,
  cmdMode = false,
  orderActive = false,
  helpActive = false,
  presetsActive = false,
  parActive = false,
  historyActive = false,
}: SecoUtilityRailProps) {
  const mainItems = [
    ...(cmdMode && onOpenOrder
      ? [{ label: 'Order', code: 'OR', icon: Table2, onClick: onOpenOrder, active: orderActive, title: 'Order matrix (OR)' }]
      : []),
    { label: 'Preset', code: 'PR', icon: Bookmark, onClick: onOpenPresets, active: presetsActive, title: 'Order presets (PR)' },
    { label: 'Par', code: 'PA', icon: Calculator, onClick: onOpenPar, active: parActive, title: 'Par stock targets (PA)' },
    { label: 'Hist', code: 'HI', icon: History, onClick: onOpenHistory, active: historyActive, title: 'Saved snapshots (HI)' },
  ];

  const renderBtn = ({
    label,
    code,
    icon: Icon,
    onClick,
    active,
    title,
    extraClass = '',
  }: {
    label: string;
    code: string;
    icon: typeof Bookmark;
    onClick: () => void;
    active: boolean;
    title: string;
    extraClass?: string;
  }) => (
    <button
      key={label}
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      aria-pressed={active || undefined}
      className={`${cmdMode ? 'w-12 py-1.5 rounded-none border' : 'w-10 py-2 rounded-lg'} flex flex-col items-center gap-1 text-[11px] font-medium transition ${
        active
          ? cmdMode
            ? 'bg-[#1c2128] text-[#f1f5f9] font-semibold border-[#f1f5f9]'
            : 'bg-[#4495d4]/20 text-[#111827] font-semibold ring-1 ring-[#4495d4]'
          : cmdMode
            ? 'border-transparent text-[#94a3b8] hover:bg-[#1c2128] hover:text-[#f1f5f9]'
            : 'text-[#111827]/75 hover:bg-[#e5e5e5]/70 hover:text-[#111827]'
      } ${extraClass}`}
    >
      {cmdMode ? <span className="h-4 font-mono text-[12px] font-bold leading-4 text-[#f1f5f9]">[{code}]</span> : <Icon className="w-4 h-4" />}
      <span className="leading-none">{label}</span>
    </button>
  );

  return (
    <aside
      aria-label="Utility tools"
      className={`${cmdMode ? 'w-14' : 'w-12'} self-stretch py-2.5 border-l flex flex-col items-center gap-1.5 shrink-0 select-none ${
        cmdMode ? 'cmd-lock bg-[#111317] border-[#30363d]' : 'bg-[#ffffff] border-[#e5e5e5]'
      }`}
    >
      {mainItems.map((it) => renderBtn(it))}
      {cmdMode &&
        renderBtn({
          label: 'Ref',
          code: '?',
          icon: HelpCircle,
          onClick: onOpenHelp,
          active: helpActive,
          title: 'Command reference (?)',
          extraClass: 'mt-auto',
        })}
    </aside>
  );
}
