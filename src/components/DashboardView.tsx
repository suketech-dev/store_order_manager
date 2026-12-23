import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  FileCheck2,
  Layers,
  Package,
  Search,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { OrderTemplate } from '../types/order';
import { getOriginalWorkbookEntry } from '../utils/excel';
import { itemHasInvalidMult, itemTotal, sortTemplates } from '../utils/orderMath';

interface DashboardViewProps {
  templates: OrderTemplate[];
  onJumpToTemplate: (tplId: string) => void;
}

interface OrderedRow {
  tplId: string;
  code: string;
  desc: string;
  mult: number;
  sum: number;
  bad: boolean;
}

export function DashboardView({ templates, onJumpToTemplate }: DashboardViewProps) {
  const [selectedTplId, setSelectedTplId] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [onlyInvalid, setOnlyInvalid] = useState(false);

  const sortedTemplates = useMemo(() => sortTemplates(templates), [templates]);

  const scopedTemplates = useMemo(
    () =>
      selectedTplId === 'ALL'
        ? sortedTemplates
        : sortedTemplates.filter((t) => t.id === selectedTplId),
    [sortedTemplates, selectedTplId],
  );

  const stats = useMemo(() => {
    const totalTemplates = scopedTemplates.length;
    let origReadyCount = 0;
    let totalSkus = 0;
    let orderedSkus = 0;
    let totalUnits = 0;
    let invalidSkus = 0;

    const dayTotals = new Map<string, { sortKey: string; label: string; units: number }>();
    const orderedRows: OrderedRow[] = [];

    scopedTemplates.forEach((t) => {
      if (getOriginalWorkbookEntry(t.id)) origReadyCount++;
      t.items.forEach((it) => {
        totalSkus++;
        const sum = itemTotal(it);
        if (sum > 0) {
          orderedSkus++;
          totalUnits += sum;
          const bad = itemHasInvalidMult(it);
          if (bad) invalidSkus++;
          orderedRows.push({ tplId: t.id, code: it.c, desc: it.d, mult: it.m, sum, bad });
        }
        t.days.forEach((d, idx) => {
          const qty = Number(it.q[idx]) || 0;
          if (qty <= 0) return;
          const raw = d.date || '';
          const parts = raw.split('/');
          // Sort dd/mm/yyyy reliably as yyyy-mm-dd when available
          const sortKey =
            parts.length === 3 ? `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}` : `D${String(idx + 1).padStart(2, '0')}`;
          const label = raw ? raw.slice(0, 5) : `D${idx + 1}`;
          const curr = dayTotals.get(sortKey);
          if (curr) curr.units += qty;
          else dayTotals.set(sortKey, { sortKey, label, units: qty });
        });
      });
    });

    const byDay = Array.from(dayTotals.values())
      .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
      .map(({ label, units }) => ({ date: label, units }));

    const byTemplate = sortedTemplates.map((t) => {
      const units = t.items.reduce((s, it) => s + itemTotal(it), 0);
      const ord = t.items.filter((it) => itemTotal(it) > 0).length;
      const bad = t.items.filter((it) => itemTotal(it) > 0 && itemHasInvalidMult(it)).length;
      const hasOrig = Boolean(getOriginalWorkbookEntry(t.id));
      return { id: t.id, units, ord, total: t.items.length, bad, hasOrig };
    });

    const maxTplUnits = Math.max(1, ...byTemplate.map((x) => x.units));
    const topSkus = [...orderedRows].sort((a, b) => b.sum - a.sum).slice(0, 8);
    const maxTopUnits = Math.max(1, topSkus[0]?.sum || 1);
    const avgPerDay = byDay.length > 0 ? Math.round(totalUnits / byDay.length) : 0;
    const progressPct = totalSkus > 0 ? Math.round((orderedSkus / totalSkus) * 100) : 0;

    return {
      totalTemplates,
      origReadyCount,
      totalSkus,
      orderedSkus,
      totalUnits,
      invalidSkus,
      avgPerDay,
      progressPct,
      byDay,
      byTemplate,
      maxTplUnits,
      orderedRows,
      topSkus,
      maxTopUnits,
    };
  }, [scopedTemplates, sortedTemplates]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return stats.orderedRows
      .filter((r) => (!onlyInvalid || r.bad) && (!q || `${r.tplId} ${r.code} ${r.desc}`.toLowerCase().includes(q)))
      .sort((a, b) => b.sum - a.sum);
  }, [stats.orderedRows, search, onlyInvalid]);

  if (templates.length === 0) {
    return (
      <div className="flex-1 min-h-[360px] flex items-center justify-center p-6 view-animate">
        <div className="w-full max-w-md rounded-2xl border-2 border-dashed border-zinc-300 dark:border-slate-700 bg-white dark:bg-[#131b26] p-8 text-center">
          <div className="w-12 h-12 mx-auto rounded-xl bg-teal-50 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300 flex items-center justify-center mb-3">
            <TrendingUp className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">ยังไม่มีข้อมูลสำหรับแดชบอร์ด</h3>
          <p className="text-xs text-zinc-500 dark:text-slate-400 mt-1.5">
            อัปโหลดไฟล์ ExportSO (.xlsx) จาก D365FO เพื่อดูสรุปยอดสั่งซื้อ ความคืบหน้า และรายการที่ต้องตรวจสอบ
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3.5 pb-4 view-animate">
      {/* Header & Template Scope Filter */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-2xl px-3.5 py-2.5 shadow-soft">
        <div className="flex items-center gap-2 min-w-0">
          <Layers className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
          <span className="text-xs sm:text-sm font-semibold text-zinc-800 dark:text-zinc-100">มุมมองข้อมูล:</span>
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-thin">
            <button
              type="button"
              onClick={() => setSelectedTplId('ALL')}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                selectedTplId === 'ALL'
                  ? 'bg-teal-700 text-white shadow-sm'
                  : 'bg-zinc-100 dark:bg-slate-800 text-zinc-600 dark:text-slate-300 hover:bg-zinc-200 dark:hover:bg-slate-700'
              }`}
            >
              ทั้งหมด ({sortedTemplates.length})
            </button>
            {sortedTemplates.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTplId(t.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                  selectedTplId === t.id
                    ? 'bg-teal-700 text-white shadow-sm'
                    : 'bg-zinc-100 dark:bg-slate-800 text-zinc-600 dark:text-slate-300 hover:bg-zinc-200 dark:hover:bg-slate-700'
                }`}
              >
                {t.id}
              </button>
            ))}
          </div>
        </div>
        {selectedTplId !== 'ALL' && (
          <button
            type="button"
            onClick={() => onJumpToTemplate(selectedTplId)}
            className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline inline-flex items-center gap-1 shrink-0"
          >
            ไปแก้ไข {selectedTplId} <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-soft">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-zinc-500 dark:text-slate-400">ต้นฉบับ D365FO</span>
            <FileCheck2 className={`w-4 h-4 ${stats.origReadyCount === stats.totalTemplates ? 'text-emerald-600' : 'text-amber-500'}`} />
          </div>
          <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums">
            {stats.origReadyCount}
            <span className="text-sm font-medium text-zinc-400"> / {stats.totalTemplates}</span>
          </div>
          <div className="text-[11px] mt-1 text-zinc-500 dark:text-slate-400">
            {stats.origReadyCount === stats.totalTemplates ? 'พร้อมส่งออก ZIP ครบทุกไฟล์' : 'บางไฟล์ไม่พบใน IndexedDB'}
          </div>
        </div>

        <div className="bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-soft">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-zinc-500 dark:text-slate-400">SKU ที่สั่งแล้ว</span>
            <Package className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          </div>
          <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums">
            {stats.orderedSkus.toLocaleString()}
            <span className="text-sm font-medium text-zinc-400"> / {stats.totalSkus.toLocaleString()}</span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-zinc-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-sky-600 transition-all duration-300"
              style={{ width: `${stats.progressPct}%` }}
            />
          </div>
        </div>

        <div className="bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-soft">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-zinc-500 dark:text-slate-400">ยอดสั่งรวมทั้งหมด</span>
            <TrendingUp className="w-4 h-4 text-teal-700 dark:text-teal-400" />
          </div>
          <div className="text-2xl font-bold text-teal-800 dark:text-teal-300 mt-1 tabular-nums">
            {stats.totalUnits.toLocaleString()}
          </div>
          <div className="text-[11px] mt-1 text-zinc-500 dark:text-slate-400 tabular-nums">
            {stats.avgPerDay > 0 ? `เฉลี่ย ${stats.avgPerDay.toLocaleString()} หน่วย/วัน` : 'หน่วย (Units)'}
          </div>
        </div>

        <div className={`rounded-2xl p-3.5 border shadow-soft ${
          stats.invalidSkus > 0
            ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800'
            : 'bg-white dark:bg-[#131b26] border-zinc-200 dark:border-slate-800'
        }`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-zinc-500 dark:text-slate-400">Multiple ผิดเงื่อนไข</span>
            {stats.invalidSkus > 0 ? (
              <ShieldAlert className="w-4 h-4 text-amber-600" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            )}
          </div>
          <div className={`text-2xl font-bold mt-1 tabular-nums ${stats.invalidSkus > 0 ? 'text-amber-700 dark:text-amber-300' : 'text-emerald-700 dark:text-emerald-400'}`}>
            {stats.invalidSkus}
          </div>
          <div className="text-[11px] mt-1 text-zinc-500 dark:text-slate-400">
            {stats.invalidSkus > 0 ? (
              <button
                type="button"
                onClick={() => setOnlyInvalid(true)}
                className="font-semibold text-amber-800 dark:text-amber-300 hover:underline"
              >
                กรองดูรายการด้านล่าง
              </button>
            ) : (
              'ผ่านการตรวจสอบทั้งหมด'
            )}
          </div>
        </div>
      </div>

      {/* Main Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        <div className="lg:col-span-7 bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-2xl p-4 shadow-soft flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">ยอดสั่งซื้อรายวัน</h3>
            <span className="text-[11px] text-zinc-400 tabular-nums">{stats.byDay.length} วัน</span>
          </div>
          <div className="h-60 flex-1">
            {stats.byDay.length === 0 ? (
              <div className="h-full flex items-center justify-center rounded-xl border border-dashed border-zinc-200 dark:border-slate-700 text-xs text-zinc-400">
                ยังไม่มีข้อมูลยอดสั่งรายวัน
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.byDay} margin={{ top: 6, right: 8, left: -8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} vertical={false} />
                  <XAxis dataKey="date" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip
                    formatter={(val: number) => [`${Number(val).toLocaleString()} หน่วย`, 'ยอดสั่ง']}
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid #334155',
                      borderRadius: '10px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                    itemStyle={{ color: '#5eead4' }}
                    labelStyle={{ color: '#cbd5e1', marginBottom: '2px' }}
                    cursor={{ fill: 'rgba(15, 118, 110, 0.08)' }}
                  />
                  <Bar dataKey="units" fill="#0f766e" radius={[6, 6, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-2xl p-4 shadow-soft flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">สรุปตาม Template</h3>
            <span className="text-[11px] text-zinc-400">คลิกเพื่อไปแก้ไข</span>
          </div>
          <div className="space-y-2.5 overflow-y-auto max-h-60 pr-1 scrollbar-thin">
            {stats.byTemplate.map((tpl) => {
              const pct = Math.round((tpl.units / stats.maxTplUnits) * 100);
              const active = selectedTplId === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => onJumpToTemplate(tpl.id)}
                  className={`w-full text-left rounded-xl p-2.5 border transition ${
                    active
                      ? 'border-teal-400 bg-teal-50/70 dark:bg-teal-950/30'
                      : 'border-zinc-100 dark:border-slate-800 hover:border-teal-300 dark:hover:border-teal-700 hover:bg-zinc-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-zinc-800 dark:text-zinc-100">
                      <span className="text-teal-700 dark:text-teal-400">{tpl.id}</span>
                      {!tpl.hasOrig && (
                        <span title="ไม่พบไฟล์ต้นฉบับใน IndexedDB"><AlertTriangle className="w-3.5 h-3.5 text-amber-500" /></span>
                      )}
                      {tpl.bad > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 text-[10px] font-semibold">
                          {tpl.bad} เตือน
                        </span>
                      )}
                    </div>
                    <span className="tabular-nums font-bold text-zinc-900 dark:text-zinc-100">
                      {tpl.units.toLocaleString()}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full rounded-full bg-zinc-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${tpl.bad > 0 ? 'bg-amber-500' : 'bg-teal-600'}`}
                      style={{ width: `${tpl.units > 0 ? Math.max(4, pct) : 0}%` }}
                    />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-zinc-500 dark:text-slate-400 tabular-nums">
                    <span>สั่งแล้ว {tpl.ord}/{tpl.total} SKU</span>
                    <span className="inline-flex items-center gap-0.5 text-teal-700 dark:text-teal-400 font-medium">
                      เปิดตาราง <ArrowUpRight className="w-3 h-3" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Top SKUs & Ordered List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {stats.topSkus.length > 0 && (
          <div className="lg:col-span-4 bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-2xl p-4 shadow-soft">
            <h3 className="text-sm font-semibold text-zinc-800 dark:text-zinc-100 mb-3">Top 8 SKU ยอดสั่งสูงสุด</h3>
            <div className="space-y-2.5">
              {stats.topSkus.map((r, i) => {
                const pct = Math.round((r.sum / stats.maxTopUnits) * 100);
                return (
                  <div key={`${r.tplId}-${r.code}`} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0 truncate">
                        <span className="font-mono text-[10px] text-zinc-400 mr-1.5">#{i + 1}</span>
                        <span className="font-medium text-zinc-800 dark:text-zinc-100">{r.desc}</span>
                      </div>
                      <span className="tabular-nums font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                        {r.sum.toLocaleString()}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-zinc-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className={`${stats.topSkus.length > 0 ? 'lg:col-span-8' : 'lg:col-span-12'} bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-soft flex flex-col`}>
          <div className="px-4 py-3 border-b border-zinc-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">
              รายการที่มียอดสั่งซื้อ ({filteredRows.length})
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="ค้นหา SKU / ชื่อ..."
                  className="h-8 pl-8 pr-2.5 text-xs rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600/30"
                />
              </div>
              <button
                type="button"
                onClick={() => setOnlyInvalid((v) => !v)}
                className={`h-8 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1 transition whitespace-nowrap ${
                  onlyInvalid
                    ? 'border-amber-400 bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-200'
                    : 'border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-zinc-600 dark:text-slate-300'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" /> เฉพาะที่เตือน
              </button>
            </div>
          </div>
          <div className="overflow-x-auto max-h-80 scrollbar-thin">
            <table className="w-full text-xs sm:text-sm">
              <thead className="sticky top-0 bg-zinc-50 dark:bg-slate-900 border-b border-zinc-200 dark:border-slate-800 text-xs">
                <tr>
                  <th className="px-3.5 py-2 text-left">Template</th>
                  <th className="px-3 py-2 text-left">SKU</th>
                  <th className="px-3 py-2 text-left">สินค้า</th>
                  <th className="px-2.5 py-2 text-right">Mult</th>
                  <th className="px-3 py-2 text-right">รวม</th>
                  <th className="px-3.5 py-2 text-center">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-slate-800">
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-xs text-zinc-400">
                      {stats.orderedRows.length === 0 ? 'ยังไม่มีรายการที่สั่งซื้อ' : 'ไม่พบรายการที่ตรงกับตัวกรอง'}
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((r) => (
                    <tr key={`${r.tplId}-${r.code}`} className="hover:bg-zinc-50 dark:hover:bg-slate-800/40">
                      <td className="px-3.5 py-2 font-semibold text-teal-700 dark:text-teal-400 whitespace-nowrap">{r.tplId}</td>
                      <td className="px-3 py-2 font-mono text-xs whitespace-nowrap">{r.code}</td>
                      <td className="px-3 py-2 max-w-[260px] truncate">{r.desc}</td>
                      <td className="px-2.5 py-2 text-right tabular-nums text-zinc-500">{r.mult}</td>
                      <td className={`px-3 py-2 text-right tabular-nums font-bold ${r.bad ? 'text-amber-600 dark:text-amber-400' : ''}`}>
                        {r.sum.toLocaleString()}
                      </td>
                      <td className="px-3.5 py-2 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onJumpToTemplate(r.tplId)}
                          className="inline-flex items-center gap-0.5 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
                        >
                          แก้ไข <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
