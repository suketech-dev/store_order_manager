import { Archive, Download, FileSpreadsheet, FileUp, Trash2, UploadCloud } from 'lucide-react';

interface ExportViewProps {
  hasData: boolean;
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
  onExportCurrentXlsx,
  onExportAllXlsx,
  onExportSeparateXlsx,
  onExportZipForD365,
  onExportCsv,
  onExportJson,
  onPickFiles,
  onClearAll,
}: ExportViewProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 view-animate">
      <div className="bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-2xl p-5 shadow-soft space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">ส่งออกข้อมูล (Export)</h3>
            <p className="text-xs text-zinc-500 dark:text-slate-400 mt-0.5">ตรวจ Pre-Flight และคงโครงสร้างต้นฉบับ D365FO ก่อนส่งออกทุกครั้ง</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={!hasData}
            onClick={onExportZipForD365}
            className="px-4 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-45 text-white text-sm font-semibold flex items-center justify-center gap-2 transition sm:col-span-2 shadow-sm"
          >
            <Archive className="w-4 h-4" /> ดาวน์โหลดรวมเป็น ZIP (1 คลิกสำหรับ D365FO)
          </button>
          <button
            type="button"
            disabled={!hasData}
            onClick={onExportSeparateXlsx}
            className="px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-45 text-white text-sm font-medium flex items-center justify-center gap-2 transition"
          >
            <Download className="w-4 h-4" /> ส่งออกแยกทุกไฟล์
          </button>
          <button
            type="button"
            disabled={!hasData}
            onClick={onExportCurrentXlsx}
            className="px-4 py-2.5 rounded-xl border border-teal-300 dark:border-teal-700 bg-teal-50 dark:bg-teal-950/30 hover:bg-teal-100 disabled:opacity-45 text-teal-800 dark:text-teal-200 text-sm font-medium flex items-center justify-center gap-2 transition"
          >
            <Download className="w-4 h-4" /> ส่งออก Template ปัจจุบัน
          </button>
          <button
            type="button"
            disabled={!hasData}
            onClick={onExportAllXlsx}
            className="px-4 py-2.5 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/30 hover:bg-emerald-100 disabled:opacity-45 text-emerald-800 dark:text-emerald-200 text-sm font-medium flex items-center justify-center gap-2 transition sm:col-span-2"
          >
            <Download className="w-4 h-4" /> รวมทุก Template ในไฟล์เดียว (.xlsx)
          </button>
          <button
            type="button"
            disabled={!hasData}
            onClick={onExportCsv}
            className="px-4 py-2.5 rounded-xl border border-zinc-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-zinc-50 dark:hover:bg-slate-800 disabled:opacity-45 text-sm font-medium transition"
          >
            ส่งออกรายการที่สั่ง (.csv)
          </button>
          <button
            type="button"
            disabled={!hasData}
            onClick={onExportJson}
            className="px-4 py-2.5 rounded-xl border border-zinc-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-zinc-50 dark:hover:bg-slate-800 disabled:opacity-45 text-sm font-medium transition"
          >
            สำรองข้อมูล (.json)
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-800 rounded-2xl p-5 shadow-soft space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 flex items-center justify-center shrink-0">
            <FileUp className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">นำเข้าไฟล์ (.xlsx / .xls / .json)</h3>
            <p className="text-xs text-zinc-500 dark:text-slate-400 mt-0.5">เลือกหลายไฟล์พร้อมกันได้ ระบบจะเก็บไฟล์ต้นฉบับลง IndexedDB อัตโนมัติ</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onPickFiles}
          className="w-full border-2 border-dashed border-zinc-300 dark:border-slate-700 hover:border-teal-500 rounded-xl p-6 text-center transition bg-zinc-50/70 dark:bg-slate-900/50"
        >
          <UploadCloud className="w-8 h-8 text-zinc-400 mx-auto mb-2" />
          <p className="text-sm font-medium text-zinc-700 dark:text-zinc-200">คลิกเพื่อเลือกไฟล์ .xlsx, .xls หรือ .json</p>
          <p className="text-xs text-zinc-500 dark:text-slate-400 mt-1">รองรับการเลือกหลาย Template ในครั้งเดียว</p>
        </button>
        <div className="pt-2 border-t border-zinc-100 dark:border-slate-800 flex items-center justify-between gap-2">
          <span className="text-xs text-zinc-500 dark:text-slate-400">ล้างข้อมูลที่นำเข้าทั้งหมดเพื่อกลับสู่หน้าเปล่า</span>
          <button
            type="button"
            onClick={onClearAll}
            className="px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-700 dark:text-rose-300 text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" /> ล้างข้อมูลทั้งหมด
          </button>
        </div>
      </div>
    </div>
  );
}
