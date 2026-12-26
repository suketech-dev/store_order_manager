import { useEffect, useMemo, useState } from 'react';
import type { RecentCommandItem } from '../../components/CommandCheatsheetRail';
import type { CommandFilterPayload, CommandPreviewTarget } from '../../components/CommandDialog';
import { TerminalOpenMatrix } from '../../components/matrix/TerminalOpenMatrix';
import type { OrderItem, OrderTemplate } from '../../types/order';
import { itemHasInvalidMult, itemTotal } from '../../utils/orderMath';

export interface CmdMatrixViewProps {
  templates: OrderTemplate[];
  activeTemplate: OrderTemplate;
  cmdPreview?: CommandPreviewTarget | null;
  cmdFlashCells?: string[];
  externalFilter?: (CommandFilterPayload & { seq: number }) | null;
  externalJumpSku?: { sku: string; seq: number } | null;
  recentCommands?: RecentCommandItem[];
}

export function CmdMatrixView({
  templates,
  activeTemplate,
  cmdPreview = null,
  cmdFlashCells = [],
  externalFilter = null,
  externalJumpSku = null,
  recentCommands = [],
}: CmdMatrixViewProps) {
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('');
  const [onlyOrdered, setOnlyOrdered] = useState(false);
  const [onlyInvalid, setOnlyInvalid] = useState(false);

  useEffect(() => {
    if (!externalFilter) return;
    if (externalFilter.reset) {
      setSearch('');
      setGroupFilter('');
      setOnlyOrdered(false);
      setOnlyInvalid(false);
    } else {
      if (externalFilter.search !== undefined) setSearch(externalFilter.search);
      if (externalFilter.group !== undefined) setGroupFilter(externalFilter.group);
      if (externalFilter.onlyOrdered !== undefined) setOnlyOrdered(externalFilter.onlyOrdered);
      if (externalFilter.onlyInvalid !== undefined) setOnlyInvalid(externalFilter.onlyInvalid);
    }
  }, [externalFilter]);

  useEffect(() => {
    if (!externalJumpSku?.sku) return;
    const el = document.querySelector(`[data-cmd-sku="${CSS.escape(externalJumpSku.sku)}"]`);
    if (el) el.scrollIntoView({ block: 'center' });
  }, [externalJumpSku]);

  const entries = useMemo(() => {
    const q = search.trim().toLowerCase();
    const gf = groupFilter.trim().toUpperCase();
    const list: Array<{ tpl: OrderTemplate; it: OrderItem }> = [];
    for (const it of activeTemplate.items) {
      if (groupFilter) {
        const itemGrp = (it.g || '').toUpperCase();
        if (gf.length === 2 ? !itemGrp.startsWith(gf) : it.g !== groupFilter) continue;
      }
      if (onlyOrdered && itemTotal(it) <= 0) continue;
      if (onlyInvalid && !itemHasInvalidMult(it)) continue;
      if (q) {
        const hay = `${it.l} ${it.c} ${it.d} ${it.g} ${it.p} ${it.n}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }
      list.push({ tpl: activeTemplate, it });
    }
    return list;
  }, [activeTemplate, search, groupFilter, onlyOrdered, onlyInvalid]);

  const footerTotals = useMemo(() => {
    const byDay = Array.from({ length: activeTemplate.days.length }, () => 0);
    let grand = 0;
    for (const { it: item } of entries) {
      item.q.forEach((v, idx) => {
        if (idx < byDay.length) byDay[idx] += Number(v) || 0;
      });
      grand += itemTotal(item);
    }
    return { byDay, grand };
  }, [activeTemplate.days.length, entries]);

  const cmdPreviewSkuSet = useMemo(() => new Set(cmdPreview?.skuCodes || []), [cmdPreview]);
  const cmdPreviewDaySet = useMemo(() => new Set(cmdPreview?.dayIndices || []), [cmdPreview]);
  const cmdFlashSet = useMemo(() => new Set(cmdFlashCells), [cmdFlashCells]);

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#000000] terminal-mouse-lock overflow-hidden">
      {/* Top 70%: Live Matrix Output */}
      <div className="flex-[7] min-h-0 flex flex-col overflow-hidden">
        <TerminalOpenMatrix
          headerTpl={activeTemplate}
          entries={entries}
          activeTemplateId={activeTemplate.id}
          cmdPreviewSkuSet={cmdPreviewSkuSet}
          cmdPreviewDaySet={cmdPreviewDaySet}
          cmdPreviewQuery={cmdPreview?.query || ''}
          cmdPreviewValues={cmdPreview?.previewValues || {}}
          cmdFlashSet={cmdFlashSet}
          footerByDay={footerTotals.byDay}
          footerGrand={footerTotals.grand}
        />
      </div>

      {/* Bottom 30%: Command Console / Output Log */}
      <section
        aria-label="Command output log"
        className="flex-[3] min-h-[120px] max-h-[220px] flex flex-col bg-[#0a0a0a] font-mono overflow-hidden shrink-0"
      >
        <div className="h-[26px] px-4 bg-[#141414] flex items-center justify-between gap-4 shrink-0 text-[#a3a3a3] uppercase">
          <span className="font-bold text-white">OUTPUT</span>
          <span className="tabular-nums text-[#808080]">{recentCommands.length} LOG</span>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-2 space-y-1">
          {recentCommands.length === 0 ? (
            <div className="text-[#767676] uppercase">
              READY — ENTER COMMAND BELOW (E.G. #5 10 AL  |  ? FOR REF)
            </div>
          ) : (
            recentCommands.map((entry, idx) => (
              <div key={`${entry.raw}-${idx}`} className="flex items-baseline gap-3 leading-snug">
                <span className="text-[#808080] tabular-nums shrink-0">{String(recentCommands.length - idx).padStart(2, '0')}</span>
                <span className="text-white font-bold shrink-0">{'>'} {entry.raw}</span>
                <span className="text-[#a3a3a3] truncate">{entry.summary}</span>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
