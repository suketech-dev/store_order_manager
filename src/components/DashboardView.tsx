import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  FileCheck2,
  FilterX,
  LineChart as LineChartIcon,
  Package,
  Printer,
  Search,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { OrderTemplate } from '../types/order';
import { getOriginalWorkbookEntry } from '../parsers/exportPatcher';
import { itemHasInvalidMult, itemTotal, sortTemplates } from '../utils/orderMath';

interface DashboardViewProps {
  templates: OrderTemplate[];
  onJumpToTemplate: (tplId: string) => void;
}

interface OrderedRow {
  tplId: string;
  code: string;
  desc: string;
  group: string;
  mult: number;
  sum: number;
  bad: boolean;
}

type SortKey = 'tplId' | 'code' | 'desc' | 'group' | 'mult' | 'sum';

const DONUT_COLORS = ['#0f766e', '#0284c7', '#10b981', '#f59e0b', '#6366f1', '#64748b'];
const PAGE_SIZE = 50;

function parseDateSortKey(raw: string, fallbackIdx: number): string {
  const parts = raw.split('/');
  if (parts.length === 3) {
    return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
  }
  return `D${String(fallbackIdx + 1).padStart(2, '0')}`;
}

export function DashboardView({ templates, onJumpToTemplate }: DashboardViewProps) {
  const [selectedTplId, setSelectedTplId] = useState<string>('ALL');
  const [selectedGroup, setSelectedGroup] = useState<string>('ALL');
  const [selectedDate, setSelectedDate] = useState<string>('ALL');
  const [chartMode, setChartMode] = useState<'bar' | 'line'>('bar');
  const [search, setSearch] = useState('');
  const [onlyInvalid, setOnlyInvalid] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('sum');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  const sortedTemplates = useMemo(() => sortTemplates(templates), [templates]);

  const filterOptions = useMemo(() => {
    const groups = new Set<string>();
    const datesMap = new Map<string, string>();
    sortedTemplates.forEach((t) => {
      t.items.forEach((it) => {
        if (it.g) groups.add(it.g);
      });
      t.days.forEach((d, idx) => {
        if (!d.date) return;
        const sk = parseDateSortKey(d.date, idx);
        datesMap.set(sk, d.date);
      });
    });
    return {
      groups: Array.from(groups).sort((a, b) => a.localeCompare(b, 'th')),
      dates: Array.from(datesMap.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([, label]) => label),
    };
  }, [sortedTemplates]);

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
    const groupTotals = new Map<string, number>();
    const orderedRows: OrderedRow[] = [];

    scopedTemplates.forEach((t) => {
      if (getOriginalWorkbookEntry(t.id)) origReadyCount++;
      t.items.forEach((it) => {
        const grp = it.g || 'Other';
        if (selectedGroup !== 'ALL' && grp !== selectedGroup) return;

        totalSkus++;
        let scopedSum = 0;
        t.days.forEach((d, idx) => {
          if (selectedDate !== 'ALL' && d.date !== selectedDate) return;
          const qty = Number(it.q[idx]) || 0;
          scopedSum += qty;
          if (qty > 0) {
            const raw = d.date || '';
            const sortKeyVal = parseDateSortKey(raw, idx);
            const label = raw ? raw.slice(0, 5) : `D${idx + 1}`;
            const curr = dayTotals.get(sortKeyVal);
            if (curr) curr.units += qty;
            else dayTotals.set(sortKeyVal, { sortKey: sortKeyVal, label, units: qty });
          }
        });

        if (scopedSum > 0) {
          orderedSkus++;
          totalUnits += scopedSum;
          groupTotals.set(grp, (groupTotals.get(grp) || 0) + scopedSum);
          const bad = itemHasInvalidMult(it);
          if (bad) invalidSkus++;
          orderedRows.push({ tplId: t.id, code: it.c, desc: it.d, group: grp, mult: it.m, sum: scopedSum, bad });
        }
      });
    });

    const byDay = Array.from(dayTotals.values())
      .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
      .map(({ label, units }) => ({ date: label, units }));

    // Doughnut composition: top 5 groups + Others (<= 6 slices per build-dashboard spec)
    const sortedGroups = Array.from(groupTotals.entries()).sort((a, b) => b[1] - a[1]);
    const byGroup: { name: string; value: number }[] = sortedGroups.slice(0, 5).map(([name, value]) => ({ name, value }));
    const otherUnits = sortedGroups.slice(5).reduce((s, [, v]) => s + v, 0);
    if (otherUnits > 0) byGroup.push({ name: 'อื่นๆ', value: otherUnits });

    const byTemplate = sortedTemplates.map((t) => {
      let units = 0;
      let ord = 0;
      let bad = 0;
      t.items.forEach((it) => {
        const s = itemTotal(it);
        units += s;
        if (s > 0) {
          ord++;
          if (itemHasInvalidMult(it)) bad++;
        }
      });
      return { id: t.id, units, ord, total: t.items.length, bad, hasOrig: Boolean(getOriginalWorkbookEntry(t.id)) };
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
      byGroup,
      byTemplate,
      maxTplUnits,
      orderedRows,
      topSkus,
      maxTopUnits,
    };
  }, [scopedTemplates, sortedTemplates, selectedGroup, selectedDate]);

  const filteredAndSortedRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = stats.orderedRows.filter(
      (r) => (!onlyInvalid || r.bad) && (!q || `${r.tplId} ${r.code} ${r.desc} ${r.group}`.toLowerCase().includes(q)),
    );
    filtered.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      const cmp =
        typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av).localeCompare(String(bv), 'th');
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return filtered;
  }, [stats.orderedRows, search, onlyInvalid, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSortedRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredAndSortedRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const hasActiveFilter = selectedTplId !== 'ALL' || selectedGroup !== 'ALL' || selectedDate !== 'ALL' || onlyInvalid || search.trim() !== '';

  const resetFilters = () => {
    setSelectedTplId('ALL');
    setSelectedGroup('ALL');
    setSelectedDate('ALL');
    setOnlyInvalid(false);
    setSearch('');
    setPage(1);
  };

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir(key === 'sum' || key === 'mult' ? 'desc' : 'asc');
    }
    setPage(1);
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return null;
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3 h-3 inline ml-0.5 text-teal-700 dark:text-teal-400" />
    ) : (
      <ArrowDown className="w-3 h-3 inline ml-0.5 text-teal-700 dark:text-teal-400" />
    );
  };

  const tooltipStyle = {
    backgroundColor: '#0f172a',
    border: '1px solid #334155',
    borderRadius: '10px',
    color: '#f8fafc',
    fontSize: '12px',
  };

  if (templates.length === 0) {
    return (
      <div className="flex-1 min-h-[360px] flex items-center justify-center p-6 view-animate">
        <div className="w-full max-w-md rounded-2xl border-2 border-dashed border-zinc-300 dark:border-slate-700 bg-white dark:bg-[#131b26] p-8 text-center">
          <div className="w-12 h-12 mx-auto rounded-xl bg-teal-50 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300 flex items-center justify-center mb-3">
            <TrendingUp className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">ยังไม่มีข้อมูลสำหรับแดชบอร์ด</h3>
          <p className="text-xs text-zinc-500 dark:text-slate-400 mt-1.5">
            อัปโหลดไฟล์ ExportSO (.xlsx) จาก D365FO เพื่อดูสรุปยอดสั่งซื้อ กราฟสัดส่วน และตารางเจาะลึก
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3.5 pb-6 view-animate">
      {/* Unified Filter Bar */}
      <div className="bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-2xl px-4 py-3 shadow-soft flex flex-wrap items-center justify-between gap-2.5 print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="กรองตาม Template"
            value={selectedTplId}
            onChange={(e) => {
              setSelectedTplId(e.target.value);
              setPage(1);
            }}
            className="h-8 px-2.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 text-zinc-800 dark:text-zinc-100"
          >
            <option value="ALL">ทุก Template ({sortedTemplates.length})</option>
            {sortedTemplates.map((t) => (
              <option key={t.id} value={t.id}>{t.id}</option>
            ))}
          </select>

          <select
            aria-label="กรองตามกลุ่มสินค้า"
            value={selectedGroup}
            onChange={(e) => {
              setSelectedGroup(e.target.value);
              setPage(1);
            }}
            className="h-8 px-2.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 text-zinc-800 dark:text-zinc-100"
          >
            <option value="ALL">ทุกกลุ่มสินค้า ({filterOptions.groups.length})</option>
            {filterOptions.groups.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>

          <select
            aria-label="กรองตามวันส่ง"
            value={selectedDate}
            onChange={(e) => {
              setSelectedDate(e.target.value);
              setPage(1);
            }}
            className="h-8 px-2.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 text-zinc-800 dark:text-zinc-100"
          >
            <option value="ALL">ทุกวันส่ง ({filterOptions.dates.length})</option>
            {filterOptions.dates.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="h-8 px-2.5 rounded-lg border border-zinc-200 dark:border-slate-700 hover:bg-zinc-100 dark:hover:bg-slate-800 text-xs font-medium text-zinc-600 dark:text-slate-300 inline-flex items-center gap-1"
            >
              <FilterX className="w-3.5 h-3.5" /> ล้างตัวกรอง
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {selectedTplId !== 'ALL' && (
            <button
              type="button"
              onClick={() => onJumpToTemplate(selectedTplId)}
              className="h-8 px-2.5 rounded-lg bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-xs font-semibold text-teal-800 dark:text-teal-300 inline-flex items-center gap-1 hover:bg-teal-100"
            >
              ไปแก้ไข {selectedTplId} <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="h-8 px-2.5 rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-zinc-50 dark:hover:bg-slate-800 text-xs font-medium text-zinc-700 dark:text-zinc-200 inline-flex items-center gap-1"
          >
            <Printer className="w-3.5 h-3.5" /> พิมพ์สรุป
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-2xl p-4 shadow-soft">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium uppercase tracking-wide text-zinc-500 dark:text-slate-400">ต้นฉบับ D365FO</span>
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

        <div className="bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-2xl p-4 shadow-soft">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium uppercase tracking-wide text-zinc-500 dark:text-slate-400">SKU ที่สั่งแล้ว</span>
            <Package className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          </div>
          <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums">
            {stats.orderedSkus.toLocaleString()}
            <span className="text-sm font-medium text-zinc-400"> / {stats.totalSkus.toLocaleString()}</span>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <div className="h-1.5 flex-1 rounded-full bg-zinc-100 dark:bg-slate-800 overflow-hidden">
              <div className="h-full rounded-full bg-sky-600 transition-all duration-300" style={{ width: `${stats.progressPct}%` }} />
            </div>
            <span className="text-[11px] font-semibold text-sky-700 dark:text-sky-400 tabular-nums">{stats.progressPct}%</span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-2xl p-4 shadow-soft">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium uppercase tracking-wide text-zinc-500 dark:text-slate-400">ยอดสั่งรวมทั้งหมด</span>
            <TrendingUp className="w-4 h-4 text-teal-700 dark:text-teal-400" />
          </div>
          <div className="text-2xl font-bold text-teal-800 dark:text-teal-300 mt-1 tabular-nums">
            {stats.totalUnits.toLocaleString()}
          </div>
          <div className="text-[11px] mt-1 text-zinc-500 dark:text-slate-400 tabular-nums">
            {stats.avgPerDay > 0 ? `เฉลี่ย ${stats.avgPerDay.toLocaleString()} หน่วย/วัน` : 'หน่วย (Units)'}
          </div>
        </div>

        <div
          className={`rounded-2xl p-4 border shadow-soft ${
            stats.invalidSkus > 0
              ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800'
              : 'bg-white dark:bg-[#131b26] border-zinc-200 dark:border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium uppercase tracking-wide text-zinc-500 dark:text-slate-400">Multiple ผิดเงื่อนไข</span>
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
                onClick={() => {
                  setOnlyInvalid(true);
                  setPage(1);
                }}
                className="font-semibold text-amber-800 dark:text-amber-300 hover:underline print:hidden"
              >
                กรองดูรายการด้านล่าง
              </button>
            ) : (
              'ผ่านการตรวจสอบทั้งหมด'
            )}
          </div>
        </div>
      </div>

      {/* Primary Chart (Daily Trend Bar/Line) + Secondary Chart (Group Doughnut) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        <div className="lg:col-span-7 bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-2xl p-4 shadow-soft flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">แนวโน้มยอดสั่งซื้อรายวัน</h3>
              <p className="text-[11px] text-zinc-400 tabular-nums">{stats.byDay.length} วันที่มีการสั่ง</p>
            </div>
            <div className="inline-flex rounded-lg border border-zinc-200 dark:border-slate-700 p-0.5 bg-zinc-50 dark:bg-slate-900 print:hidden">
              <button
                type="button"
                onClick={() => setChartMode('bar')}
                className={`px-2 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 transition ${
                  chartMode === 'bar'
                    ? 'bg-white dark:bg-teal-700 text-teal-800 dark:text-white shadow-sm'
                    : 'text-zinc-500 dark:text-slate-400'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" /> Bar
              </button>
              <button
                type="button"
                onClick={() => setChartMode('line')}
                className={`px-2 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 transition ${
                  chartMode === 'line'
                    ? 'bg-white dark:bg-teal-700 text-teal-800 dark:text-white shadow-sm'
                    : 'text-zinc-500 dark:text-slate-400'
                }`}
              >
                <LineChartIcon className="w-3.5 h-3.5" /> Line
              </button>
            </div>
          </div>
          <div className="h-64 flex-1">
            {stats.byDay.length === 0 ? (
              <div className="h-full flex items-center justify-center rounded-xl border border-dashed border-zinc-200 dark:border-slate-700 text-xs text-zinc-400">
                ยังไม่มีข้อมูลยอดสั่งรายวันตามตัวกรองที่เลือก
              </div>
            ) : chartMode === 'bar' ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.byDay} margin={{ top: 6, right: 10, left: -8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} vertical={false} />
                  <XAxis dataKey="date" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip
                    formatter={(val: number) => [`${Number(val).toLocaleString()} หน่วย`, 'ยอดสั่ง']}
                    contentStyle={tooltipStyle}
                    itemStyle={{ color: '#5eead4' }}
                    labelStyle={{ color: '#cbd5e1', marginBottom: '2px' }}
                    cursor={{ fill: 'rgba(15, 118, 110, 0.08)' }}
                  />
                  <Bar dataKey="units" fill="#0f766e" radius={[6, 6, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={stats.byDay} margin={{ top: 10, right: 12, left: -8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} vertical={false} />
                  <XAxis dataKey="date" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip
                    formatter={(val: number) => [`${Number(val).toLocaleString()} หน่วย`, 'ยอดสั่ง']}
                    contentStyle={tooltipStyle}
                    itemStyle={{ color: '#5eead4' }}
                    labelStyle={{ color: '#cbd5e1', marginBottom: '2px' }}
                  />
                  <Line type="monotone" dataKey="units" stroke="#0f766e" strokeWidth={2.5} dot={{ r: 4, fill: '#0f766e' }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-2xl p-4 shadow-soft flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">สัดส่วนตามกลุ่มสินค้า</h3>
            <span className="text-[11px] text-zinc-400">Doughnut</span>
          </div>
          {stats.byGroup.length === 0 ? (
            <div className="flex-1 min-h-[220px] flex items-center justify-center rounded-xl border border-dashed border-zinc-200 dark:border-slate-700 text-xs text-zinc-400">
              ยังไม่มีข้อมูลกลุ่มสินค้าที่สั่งซื้อ
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center flex-1">
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stats.byGroup}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius="58%"
                      outerRadius="85%"
                      paddingAngle={2}
                    >
                      {stats.byGroup.map((entry, idx) => (
                        <Cell key={entry.name} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: number) => {
                        const pct = stats.totalUnits > 0 ? ((Number(val) / stats.totalUnits) * 100).toFixed(1) : '0.0';
                        return [`${Number(val).toLocaleString()} หน่วย (${pct}%)`, 'ยอดสั่ง'];
                      }}
                      contentStyle={tooltipStyle}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1.5 text-xs">
                {stats.byGroup.map((g, idx) => {
                  const pct = stats.totalUnits > 0 ? ((g.value / stats.totalUnits) * 100).toFixed(1) : '0.0';
                  return (
                    <div key={g.name} className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                        />
                        <span className="truncate text-zinc-700 dark:text-zinc-200">{g.name}</span>
                      </div>
                      <span className="tabular-nums font-semibold text-zinc-900 dark:text-zinc-100 shrink-0">{pct}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Template Progress Strip + Top 8 SKUs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        <div className="lg:col-span-6 bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-2xl p-4 shadow-soft">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">สถานะแต่ละ Template</h3>
            <span className="text-[11px] text-zinc-400">คลิกเพื่อไปแก้ไข</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-60 overflow-y-auto pr-1 scrollbar-thin">
            {stats.byTemplate.map((tpl) => {
              const pct = Math.round((tpl.units / stats.maxTplUnits) * 100);
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => onJumpToTemplate(tpl.id)}
                  className="text-left rounded-xl p-2.5 border border-zinc-100 dark:border-slate-800 hover:border-teal-300 dark:hover:border-teal-700 hover:bg-zinc-50 dark:hover:bg-slate-800/40 transition"
                >
                  <div className="flex items-center justify-between gap-1.5 text-xs">
                    <span className="font-semibold text-teal-700 dark:text-teal-400 inline-flex items-center gap-1">
                      {tpl.id}
                      {!tpl.hasOrig && (
                        <span title="ไม่พบไฟล์ต้นฉบับใน IndexedDB">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                        </span>
                      )}
                    </span>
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
                  <div className="mt-1 flex items-center justify-between text-[10px] text-zinc-500 dark:text-slate-400 tabular-nums">
                    <span>{tpl.ord}/{tpl.total} SKU</span>
                    {tpl.bad > 0 ? (
                      <span className="text-amber-700 dark:text-amber-300 font-semibold">{tpl.bad} เตือน</span>
                    ) : (
                      <span className="text-emerald-700 dark:text-emerald-400">พร้อม</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6 bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-2xl p-4 shadow-soft">
          <h3 className="text-sm font-semibold text-zinc-800 dark:text-zinc-100 mb-3">Top 8 SKU ยอดสั่งสูงสุด</h3>
          {stats.topSkus.length === 0 ? (
            <div className="h-44 flex items-center justify-center rounded-xl border border-dashed border-zinc-200 dark:border-slate-700 text-xs text-zinc-400">
              ยังไม่มีรายการที่สั่งซื้อ
            </div>
          ) : (
            <div className="space-y-2">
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
                      <div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.max(4, pct)}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Sortable & Paginated Detail Table */}
      <div className="bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-soft">
        <div className="px-4 py-3 border-b border-zinc-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">
            รายการสั่งซื้อทั้งหมด ({filteredAndSortedRows.length.toLocaleString()})
          </div>
          <div className="flex items-center gap-2 print:hidden">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="ค้นหา SKU / ชื่อ..."
                className="h-8 pl-8 pr-2.5 text-xs rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600/30"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setOnlyInvalid((v) => !v);
                setPage(1);
              }}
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
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-xs sm:text-sm">
            <thead className="bg-zinc-50 dark:bg-slate-900 border-b border-zinc-200 dark:border-slate-800 text-xs select-none">
              <tr>
                <th onClick={() => toggleSort('tplId')} className="px-3.5 py-2.5 text-left cursor-pointer hover:text-teal-700 whitespace-nowrap">
                  Template{renderSortIcon('tplId')}
                </th>
                <th onClick={() => toggleSort('code')} className="px-3 py-2.5 text-left cursor-pointer hover:text-teal-700 whitespace-nowrap">
                  SKU{renderSortIcon('code')}
                </th>
                <th onClick={() => toggleSort('desc')} className="px-3 py-2.5 text-left cursor-pointer hover:text-teal-700">
                  สินค้า{renderSortIcon('desc')}
                </th>
                <th onClick={() => toggleSort('group')} className="px-3 py-2.5 text-left cursor-pointer hover:text-teal-700 whitespace-nowrap">
                  กลุ่ม{renderSortIcon('group')}
                </th>
                <th onClick={() => toggleSort('mult')} className="px-2.5 py-2.5 text-right cursor-pointer hover:text-teal-700 whitespace-nowrap">
                  Mult{renderSortIcon('mult')}
                </th>
                <th onClick={() => toggleSort('sum')} className="px-3 py-2.5 text-right cursor-pointer hover:text-teal-700 whitespace-nowrap">
                  รวม{renderSortIcon('sum')}
                </th>
                <th className="px-3.5 py-2.5 text-center print:hidden">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-slate-800">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-xs text-zinc-400">
                    {stats.orderedRows.length === 0 ? 'ยังไม่มีรายการที่สั่งซื้อ' : 'ไม่พบรายการที่ตรงกับตัวกรอง'}
                  </td>
                </tr>
              ) : (
                pageRows.map((r) => (
                  <tr key={`${r.tplId}-${r.code}`} className="hover:bg-zinc-50 dark:hover:bg-slate-800/40">
                    <td className="px-3.5 py-2 font-semibold text-teal-700 dark:text-teal-400 whitespace-nowrap">{r.tplId}</td>
                    <td className="px-3 py-2 font-mono text-xs whitespace-nowrap">{r.code}</td>
                    <td className="px-3 py-2 max-w-[260px] truncate">{r.desc}</td>
                    <td className="px-3 py-2 text-xs text-zinc-500 dark:text-slate-400 whitespace-nowrap">{r.group}</td>
                    <td className="px-2.5 py-2 text-right tabular-nums text-zinc-500">{r.mult}</td>
                    <td className={`px-3 py-2 text-right tabular-nums font-bold ${r.bad ? 'text-amber-600 dark:text-amber-400' : ''}`}>
                      {r.sum.toLocaleString()}
                    </td>
                    <td className="px-3.5 py-2 text-center whitespace-nowrap print:hidden">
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
        {filteredAndSortedRows.length > PAGE_SIZE && (
          <div className="px-4 py-2.5 border-t border-zinc-100 dark:border-slate-800 flex items-center justify-between text-xs text-zinc-500 dark:text-slate-400 print:hidden">
            <span className="tabular-nums">
              แสดง {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filteredAndSortedRows.length)} จาก {filteredAndSortedRows.length.toLocaleString()} รายการ
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-slate-700 disabled:opacity-40 hover:bg-zinc-100 dark:hover:bg-slate-800"
              >
                ก่อนหน้า
              </button>
              <span className="tabular-nums font-medium text-zinc-700 dark:text-zinc-200">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-slate-700 disabled:opacity-40 hover:bg-zinc-100 dark:hover:bg-slate-800"
              >
                ถัดไป
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
