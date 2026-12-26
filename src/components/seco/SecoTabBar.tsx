import { itemTotal, sortTemplates } from '../../utils/orderMath';
import { Home } from 'lucide-react';
import type { OrderTemplate } from '../../types/order';

interface SecoTabBarProps {
  templates: OrderTemplate[];
  activeTab: 'home' | string;
  onSelectHome: () => void;
  onSelectTemplate: (tplId: string) => void;
  dark?: boolean;
}

export function SecoTabBar({
  templates,
  activeTab,
  onSelectHome,
  onSelectTemplate,
  dark = false,
}: SecoTabBarProps) {
  const tabs = sortTemplates(templates);

  return (
    <nav
      aria-label="Workspace tabs"
      className={`h-[var(--seco-tabbar-h,38px)] border-b px-2 pt-1 flex items-stretch gap-px overflow-x-auto shrink-0 select-none ${
        dark ? 'bg-[#1c2128] border-[#30363d]' : 'bg-[#e5e5e5] border-[#e5e5e5]'
      }`}
    >
      <button
        type="button"
        onClick={onSelectHome}
        aria-current={activeTab === 'home' ? 'page' : undefined}
        className={`px-4 rounded-t-lg text-xs inline-flex items-center gap-1.5 shrink-0 transition ${
          activeTab === 'home'
            ? dark
              ? 'bg-[#111317] text-[#f1f5f9] font-bold'
              : 'bg-[#ffffff] text-[#111827] font-bold'
            : dark
              ? 'bg-[#1c2128] text-[#94a3b8] hover:bg-[#111317]/60 hover:text-[#f1f5f9]'
              : 'bg-[#e5e5e5] text-[#111827]/75 hover:bg-[#ffffff]/60 hover:text-[#111827]'
        }`}
      >
        <Home className="w-3.5 h-3.5" />
        Start
      </button>

      {tabs.map((t, idx) => {
        const active = activeTab === t.id;
        const prevActive = idx === 0 ? activeTab === 'home' : activeTab === tabs[idx - 1].id;
        const units = t.items.reduce((sum, it) => sum + itemTotal(it), 0);
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onSelectTemplate(t.id)}
            aria-current={active ? 'page' : undefined}
            title={t.file}
            className={`relative flex-1 min-w-[84px] max-w-[180px] px-4 rounded-t-lg text-xs font-mono inline-flex items-center justify-center transition ${
              active
                ? dark
                  ? 'bg-[#111317] text-[#f1f5f9] font-bold'
                  : 'bg-[#ffffff] text-[#111827] font-bold'
                : dark
                  ? 'bg-[#1c2128] text-[#94a3b8] hover:bg-[#111317]/60 hover:text-[#f1f5f9]'
                  : 'bg-[#e5e5e5] text-[#111827]/75 hover:bg-[#ffffff]/60 hover:text-[#111827]'
            }`}
          >
            {!active && !prevActive && (
              <span
                aria-hidden="true"
                className={`absolute left-0 top-2 bottom-2 w-px ${dark ? 'bg-[#30363d]' : 'bg-[#111827]/20'}`}
              />
            )}
            <span className="truncate">{t.id}</span>
            {units > 0 && (
              <span
                className={`ml-1.5 px-1.5 rounded-full text-[12px] font-semibold tabular-nums ${
                  dark ? 'bg-[#5b9e4d]/25 text-[#d1fae5]' : 'bg-[#5b9e4d]/20 text-[#111827]'
                }`}
                title={`${units.toLocaleString()} units ordered`}
              >
                {units.toLocaleString()}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
