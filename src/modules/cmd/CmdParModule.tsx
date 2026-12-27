import { useMemo } from 'react';
import type { OrderTemplate, ParEntry } from '../../types/order';
import { calcSuggestedQty } from '../../utils/orderMath';

export interface CmdParModuleProps {
  template: OrderTemplate;
  parMap: Record<string, ParEntry>;
  search: string;
  dayIdx: number;
}

export function CmdParModule({ template, parMap, search, dayIdx }: CmdParModuleProps) {
  const matched = useMemo(() => {
    const q = search.trim().toLowerCase();
    return template.items
      .map((it, idx) => ({ it, ln: idx + 1 }))
      .filter(({ it }) => !q || `${it.c} ${it.d}`.toLowerCase().includes(q));
  }, [template.items, search]);

  const totalSug = useMemo(
    () =>
      matched.reduce((acc, { it }) => {
        const en = parMap[it.c] || { par: 0, onHand: 0 };
        return acc + calcSuggestedQty(en.par, en.onHand, it.m);
      }, 0),
    [matched, parMap],
  );

  const dayLabel = template.days[dayIdx]?.date || `DAY ${dayIdx + 1}`;

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#000000] text-[#f1f5f9] font-mono text-[13px] terminal-mouse-lock overflow-hidden">
      <div className="px-4 py-2 border-b border-[#262626] flex items-center justify-between gap-4 shrink-0">
        <div className="font-bold tracking-wide text-[#f1f5f9]">
          [PA] PAR CALCULATOR · {template.id}
          {search && <span className="ml-2 text-[#94a3b8] font-normal">FILTER: {search}</span>}
        </div>
        <div className="text-[12px] text-[#94a3b8]">
          TARGET [{dayIdx + 1}/{template.days.length}]:{' '}
          <span className="text-[#f1f5f9] font-bold">{dayLabel}</span> · TOTAL SUGGEST:{' '}
          <span className="text-[#f1f5f9] font-bold">{totalSug.toLocaleString()}</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 scrollbar-thin">
        <table className="w-full text-[13px] font-mono">
          <thead className="sticky top-0 bg-[#000000] border-b border-[#1c2128] text-[11px] text-[#94a3b8] uppercase z-10">
            <tr>
              <th className="py-1.5 text-left w-[42px]">LN</th>
              <th className="py-1.5 text-left w-[108px]">CODE</th>
              <th className="py-1.5 text-left">DESCRIPTION</th>
              <th className="py-1.5 text-right w-[60px]">MULT</th>
              <th className="py-1.5 text-right w-[80px]">PAR</th>
              <th className="py-1.5 text-right w-[90px]">ON HAND</th>
              <th className="py-1.5 text-right w-[90px]">SUGGEST</th>
            </tr>
          </thead>
          <tbody>
            {matched.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-[#94a3b8]">
                  -- NO MATCHING ITEMS --
                </td>
              </tr>
            ) : (
              matched.map(({ it, ln }) => {
                const entry = parMap[it.c] || { par: 0, onHand: 0 };
                const sug = calcSuggestedQty(entry.par, entry.onHand, it.m);
                const active = entry.par > 0 || entry.onHand > 0;
                return (
                  <tr key={it.c}>
                    <td className="py-1 tabular-nums text-[#94a3b8]">{String(ln).padStart(2, '0')}</td>
                    <td className={`py-1 tabular-nums ${active ? 'text-[#f1f5f9]' : 'text-[#94a3b8]'}`}>{it.c}</td>
                    <td className={`py-1 truncate max-w-[340px] ${active ? 'text-[#f1f5f9] font-semibold' : 'text-[#94a3b8]'}`}>
                      {it.d}
                    </td>
                    <td className="py-1 text-right tabular-nums text-[#94a3b8]">{it.m}</td>
                    <td className={`py-1 text-right tabular-nums ${entry.par > 0 ? 'text-[#f1f5f9] font-bold' : 'text-[#475569]'}`}>
                      {entry.par > 0 ? entry.par.toLocaleString() : '·'}
                    </td>
                    <td className={`py-1 text-right tabular-nums ${entry.onHand > 0 ? 'text-[#f1f5f9] font-bold' : 'text-[#475569]'}`}>
                      {entry.onHand > 0 ? entry.onHand.toLocaleString() : '·'}
                    </td>
                    <td className={`py-1 text-right tabular-nums font-bold ${sug > 0 ? 'text-[#f1f5f9]' : 'text-[#475569]'}`}>
                      {sug > 0 ? sug.toLocaleString() : '·'}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
