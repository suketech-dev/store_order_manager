import { Home } from 'lucide-react';
import type { OrderTemplate } from '../../types/order';

interface SecoTabBarProps {
  templates: OrderTemplate[];
  activeTab: 'home' | string;
  onSelectHome: () => void;
  onSelectTemplate: (tplId: string) => void;
}

/**
 * SECO Release 29.4 enlarged tab bar:
 * - Grey bar & unselected tabs (#e5e5e5)
 * - Subtle separators between unselected tabs
 * - Crisp white active tab (#ffffff)
 * - Enlarged tabs fill available horizontal space
 */
export function SecoTabBar({
  templates,
  activeTab,
  onSelectHome,
  onSelectTemplate,
}: SecoTabBarProps) {
  return (
    <nav
      aria-label="Workspace tabs"
      className="h-[var(--seco-tabbar-h,38px)] bg-[#e5e5e5] border-b border-[#e5e5e5] px-2 pt-1 flex items-stretch gap-px overflow-x-auto shrink-0 select-none"
    >
      <button
        type="button"
        onClick={onSelectHome}
        aria-current={activeTab === 'home' ? 'page' : undefined}
        className={`px-4 rounded-t-lg text-xs inline-flex items-center gap-1.5 shrink-0 transition ${
          activeTab === 'home'
            ? 'bg-[#ffffff] text-[#111827] font-bold'
            : 'bg-[#e5e5e5] text-[#111827]/75 hover:bg-[#ffffff]/60 hover:text-[#111827]'
        }`}
      >
        <Home className="w-3.5 h-3.5" />
        Start
      </button>

      {templates.map((t, idx) => {
        const active = activeTab === t.id;
        const prevActive = idx === 0 ? activeTab === 'home' : activeTab === templates[idx - 1].id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onSelectTemplate(t.id)}
            aria-current={active ? 'page' : undefined}
            title={t.file}
            className={`relative flex-1 min-w-[84px] max-w-[180px] px-4 rounded-t-lg text-xs font-mono inline-flex items-center justify-center transition ${
              active
                ? 'bg-[#ffffff] text-[#111827] font-bold'
                : 'bg-[#e5e5e5] text-[#111827]/75 hover:bg-[#ffffff]/60 hover:text-[#111827]'
            }`}
          >
            {!active && !prevActive && (
              <span
                aria-hidden="true"
                className="absolute left-0 top-2 bottom-2 w-px bg-[#111827]/20"
              />
            )}
            <span className="truncate">{t.id}</span>
          </button>
        );
      })}
    </nav>
  );
}
