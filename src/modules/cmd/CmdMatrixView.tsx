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
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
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

    </div>
  );
}
