import {
  Archive,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileUp,
  Lock,
  Trash2,
  UploadCloud,
  AlertTriangle,
} from 'lucide-react';
import type { OrderTemplate } from '../types/order';
import { getOriginalWorkbookEntry } from '../parsers/exportPatcher';
import { itemTotal, sortTemplates } from '../utils/orderMath';

interface ExportViewProps {
  hasData: boolean;
  storeCode: string;
  storeName: string;
  templates: OrderTemplate[];
  onExportCurrentXlsx: () => void;
  onExportAllXlsx: () => void;
  onExportSeparateXlsx: () => void;
  onExportZipForD365: () => void;
  onExportCsv: () => void;
  onExportJson: () => void;
  onPickFiles: () => void;
  onClearAll: () => void;
}

export function ExportView({
  hasData,
  storeCode,
  storeName,
  templates,
  onExportCurrentXlsx,
  onExportAllXlsx,
  onExportSeparateXlsx,
  onExportZipForD365,
  onExportCsv,
  onExportJson,
  onPickFiles,
  onClearAll,
}: ExportViewProps) {
  const sorted = sortTemplates(templates);

  return (
    <div className="space-y-4 pb-6 view-animate">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#0a0a0a] border border-[#262626] rounded-2xl p-5 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#ededed]">ส่งออกข้อมูล (Export)</h3>
              <p className="text-xs text-[#8a8a8a] mt-0.5">
                ตรวจ Pre-Flight และคงโครงสร้างต้นฉบับ D365FO ก่อนส่งออกทุกครั้ง
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={!hasData}
              onClick={onExportZipForD365}
              className="px-4 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-black text-sm font-semibold flex items-center justify-center gap-2 transition sm:col-span-2 shadow-sm"
            >
              <Archive className="w-4 h-4" /> ดาวน์โหลดรวมเป็น ZIP (1 คลิกสำหรับ D365FO)
            </button>
            <button
              type="button"
              disabled={!hasData}
              onClick={onExportSeparateXlsx}
              className="px-4 py-2.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 disabled:opacity-40 disabled:cursor-not-allowed text-emerald-300 text-sm font-medium flex items-center justify-center gap-2 transition"
            >
              <Download className="w-4 h-4" /> ส่งออกแยกทุกไฟล์
            </button>
            <button
              type="button"
              disabled={!hasData}
              onClick={onExportCurrentXlsx}
              className="px-4 py-2.5 rounded-xl border border-sky-500/35 bg-sky-500/10 hover:bg-sky-500/20 disabled:opacity-40 disabled:cursor-not-allowed text-sky-300 text-sm font-medium flex items-center justify-center gap-2 transition"
            >
              <Download className="w-4 h-4" /> ส่งออก Template ปัจจุบัน
            </button>
            <button
              type="button"
              disabled={!hasData}
              onClick={onExportAllXlsx}
              className="px-4 py-2.5 rounded-xl border border-[#333333] bg-[#111111] hover:bg-[#1a1a1a] disabled:opacity-40 disabled:cursor-not-allowed text-[#ededed] text-sm font-medium flex items-center justify-center gap-2 transition sm:col-span-2"
            >
              <Download className="w-4 h-4 text-[#a1a1a1]" /> รวมทุก Template ในไฟล์เดียว (.xlsx)
            </button>
            <button
              type="button"
              disabled={!hasData}
              onClick={onExportCsv}
              className="px-4 py-2.5 rounded-xl border border-[#262626] bg-[#111111] hover:bg-[#1a1a1a] disabled:opacity-40 disabled:cursor-not-allowed text-[#a1a1a1] hover:text-white text-sm font-medium transition"
            >
              ส่งออกรายการที่สั่ง (.csv)
            </button>
            <button
              type="button"
              disabled={!hasData}
              onClick={onExportJson}
              className="px-4 py-2.5 rounded-xl border border-[#262626] bg-[#111111] hover:bg-[#1a1a1a] disabled:opacity-40 disabled:cursor-not-allowed text-[#a1a1a1] hover:text-white text-sm font-medium transition"
            >
              สำรองข้อมูล (.json)
            </button>
          </div>
        </div>

        <div className="bg-[#0a0a0a] border border-[#262626] rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/30 text-sky-400 flex items-center justify-center shrink-0">
                <FileUp className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-[#ededed]">นำเข้าไฟล์ (.xlsx / .xls / .json)</h3>
                <p className="text-xs text-[#8a8a8a] mt-0.5">
                  เลือกหลายไฟล์พร้อมกันได้ ระบบจะเก็บไฟล์ต้นฉบับลง IndexedDB อัตโนมัติ
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onPickFiles}
              className="w-full border-2 border-dashed border-[#262626] hover:border-sky-500/60 rounded-xl p-6 text-center transition bg-[#111111] hover:bg-[#151515] group"
            >
              <UploadCloud className="w-8 h-8 text-sky-400/80 group-hover:text-sky-400 mx-auto mb-2 transition" />
              <p className="text-sm font-medium text-[#ededed]">คลิกเพื่อเลือกไฟล์ .xlsx, .xls หรือ .json</p>
              <p className="text-xs text-[#8a8a8a] mt-1">รองรับการเลือกหลาย Template ในครั้งเดียว</p>
            </button>
          </div>
          <div className="pt-3 border-t border-[#1f1f1f] flex items-center justify-between gap-2">
            <span className="text-xs text-[#8a8a8a]">ล้างข้อมูลที่นำเข้าทั้งหมดเพื่อกลับสู่หน้าเปล่า</span>
            <button
              type="button"
              onClick={onClearAll}
              className="px-3 py-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-medium inline-flex items-center gap-1.5 transition shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" /> ล้างข้อมูลทั้งหมด
            </button>
          </div>
        </div>
      </div>

      {/* Read-only D365FO template status */}
      <div className="bg-[#0a0a0a] border border-[#262626] rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#262626] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#ededed]">
            <Lock className="w-4 h-4 text-amber-400" />
            สถานะไฟล์ต้นฉบับ D365FO
            {(storeCode || storeName) && (
              <span className="text-xs font-normal text-[#8a8a8a]">
                · {[storeCode ? `Code Sun: ${storeCode}` : '', storeName].filter(Boolean).join(' ')}
              </span>
            )}
          </div>
          <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30">
            Locked Template · แก้ได้เฉพาะ Qty
          </span>
        </div>
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-xs sm:text-sm">
            <thead className="bg-[#111111] border-b border-[#262626] text-xs text-[#a1a1a1]">
              <tr>
                <th className="px-4 py-2.5 text-left font-medium">Template</th>
                <th className="px-4 py-2.5 text-left font-medium">ชื่อไฟล์ต้นฉบับ</th>
                <th className="px-3 py-2.5 text-center font-medium">วัน</th>
                <th className="px-3 py-2.5 text-right font-medium">SKU</th>
                <th className="px-3 py-2.5 text-right font-medium">สั่งแล้ว</th>
                <th className="px-3 py-2.5 text-right font-medium">รวมหน่วย</th>
                <th className="px-4 py-2.5 text-center font-medium">ต้นฉบับ D365FO</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1a1a1a]">
              {sorted.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-xs text-[#8a8a8a]">
                    ยังไม่มีไฟล์ Template ที่โหลดเข้าสู่ระบบ
                  </td>
                </tr>
              ) : (
                sorted.map((t) => {
                  const ord = t.items.filter((it) => itemTotal(it) > 0).length;
                  const units = t.items.reduce((s, it) => s + itemTotal(it), 0);
                  const hasOrig = Boolean(getOriginalWorkbookEntry(t.id));
                  return (
                    <tr key={t.id} className="hover:bg-[#111111] transition-colors">
                      <td className="px-4 py-2.5 font-semibold text-sky-400">{t.id}</td>
                      <td className="px-4 py-2.5 text-xs font-mono text-[#a1a1a1]">{t.file}</td>
                      <td className="px-3 py-2.5 text-center tabular-nums text-[#d4d4d4]">{t.days.length}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-[#d4d4d4]">{t.items.length}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-[#d4d4d4]">{ord}</td>
                      <td className={`px-3 py-2.5 text-right tabular-nums font-semibold ${units > 0 ? 'text-emerald-400' : 'text-[#525252]'}`}>
                        {units.toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        {hasOrig ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" /> พร้อม
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-400">
                            <AlertTriangle className="w-3.5 h-3.5" /> ไม่พบ
                          </span>
                        )}
                      </td>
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
