import { FileSpreadsheet, Sparkles, UploadCloud } from 'lucide-react';
import { useState } from 'react';

interface EmptyStateProps {
  onPickFiles: () => void;
  onDropFiles: (files: FileList) => void;
}

export function EmptyState({ onPickFiles, onDropFiles }: EmptyStateProps) {
  const [dragging, setDragging] = useState(false);

  return (
    <div className="flex-1 min-h-[400px] flex items-center justify-center p-4 view-animate">
      <div
        onDragEnter={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (e.dataTransfer.files?.length) onDropFiles(e.dataTransfer.files);
        }}
        className={`w-full max-w-3xl bg-white dark:bg-[#131b26] border-2 border-dashed rounded-3xl p-8 sm:p-12 text-center shadow-soft transition-all duration-200 ${
          dragging
            ? 'border-teal-600 bg-teal-50/70 dark:bg-teal-950/30 scale-[1.01]'
            : 'border-zinc-300 dark:border-slate-700'
        }`}
      >
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300 border border-teal-200/80 dark:border-teal-700 mb-5">
          <Sparkles className="w-3.5 h-3.5" /> D365FO ExportSO · Template Locked
        </div>
        <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-teal-600 to-emerald-600 text-white shadow-md shadow-teal-600/20 flex items-center justify-center mb-5">
          <FileSpreadsheet className="w-8 h-8" />
        </div>
        <h2 className="text-xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
          เริ่มใบสั่งซื้อรอบสัปดาห์นี้
        </h2>
        <p className="text-sm sm:text-[15px] text-zinc-500 dark:text-slate-400 mt-2.5 max-w-lg mx-auto leading-relaxed">
          อัปโหลดไฟล์ <span className="font-semibold text-zinc-700 dark:text-zinc-200">ExportSO (.xlsx)</span> ที่สร้างจาก D365FO วันจันทร์ เพื่อกรอกยอดสั่งซื้อ ระบบจะล็อกโครงสร้างเดิมและบันทึกอัตโนมัติในเครื่องแม้ออฟไลน์
        </p>

        <div className="mt-7 flex items-center justify-center">
          <button
            type="button"
            onClick={onPickFiles}
            className="h-11 px-7 rounded-xl bg-gradient-to-r from-teal-700 to-emerald-700 hover:from-teal-800 hover:to-emerald-800 text-white text-sm font-semibold shadow-sm transition inline-flex items-center gap-2"
          >
            <UploadCloud className="w-4 h-4" />
            เลือกไฟล์ ExportSO (.xlsx)
          </button>
        </div>

        <div className="mt-9 pt-6 border-t border-zinc-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
          {[
            ['1', 'bg-teal-100 text-teal-800 dark:bg-teal-900/50 dark:text-teal-300', 'Load file (D365FO)', 'อัปโหลด .xlsx ต้นฉบับหลาย Template พร้อมกัน ระบบเก็บลง IndexedDB อัตโนมัติ'],
            ['2', 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300', 'Order (เฉพาะ Qty 0–9)', 'คีย์เร็วด้วยคีย์บอร์ด ตรวจความถูกต้องทันที และทำงานต่อได้แม้เน็ตหลุด'],
            ['3', 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300', 'Review & Export ZIP', 'ล็อกส่งออกหากพบข้อผิดพลาด และดาวน์โหลด .xlsx ตามชื่อไฟล์ต้นฉบับ'],
          ].map(([step, badge, title, desc]) => (
            <div key={step} className="rounded-2xl bg-zinc-50 dark:bg-slate-900/60 border border-zinc-200/70 dark:border-slate-800 p-4">
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold mb-2.5 ${badge}`}>{step}</div>
              <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-100">{title}</div>
              <div className="text-[11px] text-zinc-500 dark:text-slate-400 mt-1 leading-relaxed">{desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
