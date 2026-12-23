import { ArrowUpRight } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { OrderTemplate } from '../types/order';
import { itemHasInvalidMult, itemTotal } from '../utils/orderMath';

interface DashboardViewProps {
  templates: OrderTemplate[];
  onJumpToTemplate: (tplId: string) => void;
}

export function DashboardView({ templates, onJumpToTemplate }: DashboardViewProps) {
  const totalTemplates = templates.length;
  const totalSkus = templates.reduce((s, t) => s + t.items.length, 0);
  let orderedSkus = 0;
  let totalUnits = 0;
  let invalidSkus = 0;

  const dayMap: Record<string, number> = {};
  const orderedRows: { tplId: string; code: string; desc: string; sum: number; bad: boolean }[] = [];

  templates.forEach((t) => {
    t.items.forEach((it) => {
      const sum = itemTotal(it);
      if (sum > 0) {
        orderedSkus++;
        totalUnits += sum;
        const bad = itemHasInvalidMult(it);
        if (bad) invalidSkus++;
        orderedRows.push({ tplId: t.id, code: it.c, desc: it.d, sum, bad });
        t.days.forEach((d, idx) => {
          const key = d.date ? d.date.slice(0, 5) : `D${idx + 1}`;
          dayMap[key] = (dayMap[key] || 0) + (Number(it.q[idx]) || 0);
        });
      }
    });
  });

  const byTemplate = templates.map((t) => ({
    name: t.id,
    units: t.items.reduce((s, it) => s + itemTotal(it), 0),
  }));

  const byDay = Object.entries(dayMap).map(([date, units]) => ({ date, units }));

  const topSkus = [...orderedRows]
    .sort((a, b) => b.sum - a.sum)
    .slice(0, 8)
    .map((r) => ({ name: r.code, units: r.sum }));

  return (
    <div className="space-y-4 view-animate">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          ['Templates ทั้งหมด', totalTemplates.toString(), totalTemplates > 0 ? 'ExportSO Templates' : 'ยังไม่มีไฟล์'],
          ['รายการ SKU ทั้งหมด', totalSkus.toLocaleString(), `สั่งแล้ว ${orderedSkus} รายการ`],
          ['ยอดสั่งรวมทั้งหมด', totalUnits.toLocaleString(), 'หน่วย (Units)'],
          ['Multiple ผิดเงื่อนไข', invalidSkus.toString(), invalidSkus > 0 ? 'ควรตรวจสอบก่อนส่งออก' : 'ผ่านทั้งหมด'],
        ].map(([label, val, sub]) => (
          <div key={label} className="bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-2xl p-4 shadow-soft">
            <div className="text-xs font-medium text-zinc-500 dark:text-slate-400">{label}</div>
            <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums">{val}</div>
            <div className="text-xs text-zinc-400 mt-1">{sub}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-2xl p-4 shadow-soft">
          <h3 className="text-sm font-semibold text-zinc-800 dark:text-zinc-100 mb-3">ยอดสั่งซื้อแยกตาม Template</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byTemplate}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
                <XAxis dataKey="name" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Bar dataKey="units" fill="#0f766e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-2xl p-4 shadow-soft">
          <h3 className="text-sm font-semibold text-zinc-800 dark:text-zinc-100 mb-3">ยอดสั่งซื้อแยกตามวัน</h3>
          <div className="h-64">
            {byDay.length === 0 ? (
              <div className="h-full flex items-center justify-center rounded-xl border border-dashed border-zinc-200 dark:border-slate-700 text-sm text-zinc-400">
                ยังไม่มีข้อมูลยอดสั่งรายวัน
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byDay}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
                  <XAxis dataKey="date" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="units" fill="#0284c7" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {topSkus.length > 0 && (
        <div className="bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-2xl p-4 shadow-soft">
          <h3 className="text-sm font-semibold text-zinc-800 dark:text-zinc-100 mb-3">Top 8 SKU ที่มียอดสั่งสูงสุด</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topSkus} layout="vertical" margin={{ left: 24 }}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
                <XAxis type="number" fontSize={12} />
                <YAxis type="category" dataKey="name" fontSize={11} width={88} />
                <Tooltip />
                <Bar dataKey="units" fill="#10b981" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-soft">
        <div className="px-4 py-3 border-b border-zinc-200 dark:border-slate-800 text-sm font-semibold">รายการที่มียอดสั่งซื้อ ({orderedRows.length})</div>
        <div className="overflow-x-auto max-h-96 scrollbar-thin">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-zinc-50 dark:bg-slate-900 border-b border-zinc-200 dark:border-slate-800 text-xs">
              <tr>
                <th className="px-4 py-2 text-left">Template</th>
                <th className="px-4 py-2 text-left">SKU</th>
                <th className="px-4 py-2 text-left">สินค้า</th>
                <th className="px-4 py-2 text-right">รวม</th>
                <th className="px-4 py-2 text-center">แก้ไข</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-slate-800">
              {orderedRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-zinc-400">ยังไม่มีรายการที่สั่งซื้อ</td>
                </tr>
              ) : (
                orderedRows.map((r) => (
                  <tr key={`${r.tplId}-${r.code}`} className="hover:bg-zinc-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-2 font-semibold text-teal-700 dark:text-teal-400">{r.tplId}</td>
                    <td className="px-4 py-2 font-mono text-xs">{r.code}</td>
                    <td className="px-4 py-2">{r.desc}</td>
                    <td className={`px-4 py-2 text-right tabular-nums font-bold ${r.bad ? 'text-amber-600' : ''}`}>{r.sum.toLocaleString()}</td>
                    <td className="px-4 py-2 text-center">
                      <button
                        type="button"
                        onClick={() => onJumpToTemplate(r.tplId)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
                      >
                        ไปแก้ไข <ArrowUpRight className="w-3.5 h-3.5" />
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
  );
}
