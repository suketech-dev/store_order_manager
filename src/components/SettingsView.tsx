import { CalendarDays, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { OrderTemplate } from '../types/order';
import { itemTotal, sortTemplates } from '../utils/orderMath';

interface SettingsViewProps {
  storeCode: string;
  storeName: string;
  templates: OrderTemplate[];
  onSaveStore: (code: string, name: string) => void;
  onShiftWeek: (startDateStr: string) => void;
}

export function SettingsView({ storeCode, storeName, templates, onSaveStore, onShiftWeek }: SettingsViewProps) {
  const [code, setCode] = useState(storeCode);
  const [name, setName] = useState(storeName);
  const [weekStart, setWeekStart] = useState('');

  useEffect(() => {
    setCode(storeCode);
    setName(storeName);
  }, [storeCode, storeName]);

  return (
    <div className="space-y-4 view-animate">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-2xl p-5 shadow-soft space-y-4">
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">ข้อมูลสาขา (Header ExportSO)</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-slate-300 mb-1">Code Sun (รหัสสาขา)</label>
              <input value={code} onChange={(e) => setCode(e.target.value)} type="text" className="w-full px-3 py-2 text-sm border border-zinc-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900" />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-slate-300 mb-1">Store Name (ชื่อสาขา)</label>
              <input value={name} onChange={(e) => setName(e.target.value)} type="text" className="w-full px-3 py-2 text-sm border border-zinc-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900" />
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSaveStore(code.trim(), name.trim())}
            className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium inline-flex items-center gap-2"
          >
            <Save className="w-4 h-4" /> บันทึกข้อมูลสาขา
          </button>
        </div>

        <div className="bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-2xl p-5 shadow-soft space-y-4">
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-teal-700 dark:text-teal-400" /> ปรับวันที่รอบสัปดาห์ใหม่
          </h3>
          <p className="text-xs text-zinc-500 dark:text-slate-400">เลือกวันเริ่มต้นเพื่อเลื่อนวันที่ของทุก Template ให้อัตโนมัติ</p>
          <div className="flex flex-wrap gap-2">
            <input value={weekStart} onChange={(e) => setWeekStart(e.target.value)} type="date" className="px-3 py-2 text-sm border border-zinc-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900" />
            <button
              type="button"
              disabled={!weekStart || templates.length === 0}
              onClick={() => onShiftWeek(weekStart)}
              className="px-4 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 disabled:opacity-45 text-white text-sm font-medium"
            >
              อัปเดตวันที่ทั้งหมด
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-soft">
        <div className="px-4 py-3 border-b border-zinc-200 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">โครงสร้าง Template ที่โหลดเข้าสู่ระบบ</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-zinc-50 dark:bg-slate-900 border-b border-zinc-200 dark:border-slate-800 text-xs">
              <tr>
                <th className="px-4 py-2.5 text-left">Template ID</th>
                <th className="px-4 py-2.5 text-left">ไฟล์</th>
                <th className="px-4 py-2.5 text-center">จำนวนวัน</th>
                <th className="px-4 py-2.5 text-right">SKU</th>
                <th className="px-4 py-2.5 text-right">สั่งแล้ว</th>
                <th className="px-4 py-2.5 text-right">รวมหน่วย</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-slate-800">
              {templates.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-zinc-400">
                    ยังไม่มีข้อมูล Template — กรุณาอัปโหลดไฟล์ Excel (.xlsx / .xls) หรือ JSON ที่แท็บนำเข้า / ส่งออก
                  </td>
                </tr>
              ) : (
                sortTemplates(templates).map((t) => {
                  const ord = t.items.filter((it) => itemTotal(it) > 0).length;
                  const units = t.items.reduce((s, it) => s + itemTotal(it), 0);
                  return (
                    <tr key={t.id} className="hover:bg-zinc-50 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-2.5 font-semibold text-teal-700 dark:text-teal-400">{t.id}</td>
                      <td className="px-4 py-2.5 text-xs font-mono text-zinc-500">{t.file}</td>
                      <td className="px-4 py-2.5 text-center tabular-nums">{t.days.length}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{t.items.length}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{ord}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-semibold">{units.toLocaleString()}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
