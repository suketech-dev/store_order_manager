import { Lock } from 'lucide-react';
import type { OrderTemplate } from '../types/order';
import { itemTotal, sortTemplates } from '../utils/orderMath';

interface SettingsViewProps {
  storeCode: string;
  storeName: string;
  templates: OrderTemplate[];
}

export function SettingsView({ storeCode, storeName, templates }: SettingsViewProps) {
  return (
    <div className="space-y-4 view-animate">
      <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
        <Lock className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
        <div>
          <div className="font-semibold">ล็อกโครงสร้างข้อมูลตาม D365FO Template</div>
          <p className="text-xs opacity-90 mt-0.5">
            ระบบอนุญาตให้แก้ไขได้เฉพาะ <strong>ช่องจำนวนสั่งซื้อ (Qty)</strong> เท่านั้น ห้ามแก้ไขรหัสสาขา, ชื่อสาขา, วันที่, SO Number, หมายเหตุ หรือเพิ่ม/ลบรายการ SKU เพื่อป้องกันไฟล์ไม่ผ่านการนำเข้า D365FO
          </p>
        </div>
      </div>

      <div className="bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-2xl p-5 shadow-soft space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">ข้อมูลสาขา (อ่านอย่างเดียว · D365FO)</h3>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-zinc-100 dark:bg-slate-800 text-zinc-600 dark:text-slate-300 border border-zinc-200 dark:border-slate-700">
            <Lock className="w-3 h-3" /> Locked
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <div className="text-xs font-medium text-zinc-500 dark:text-slate-400 mb-1">Code Sun (รหัสสาขา)</div>
            <div className="w-full px-3 py-2 text-sm border border-zinc-200 dark:border-slate-700 rounded-xl bg-zinc-50 dark:bg-slate-900/70 text-zinc-800 dark:text-zinc-200 font-mono">
              {storeCode || '—'}
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500 dark:text-slate-400 mb-1">Store Name (ชื่อสาขา)</div>
            <div className="w-full px-3 py-2 text-sm border border-zinc-200 dark:border-slate-700 rounded-xl bg-zinc-50 dark:bg-slate-900/70 text-zinc-800 dark:text-zinc-200">
              {storeName || '—'}
            </div>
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
