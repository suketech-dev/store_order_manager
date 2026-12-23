import { FileDown, FileSpreadsheet, Sparkles, UploadCloud } from 'lucide-react';
import { useState } from 'react';

interface EmptyStateProps {
  onPickFiles: () => void;
  onDropFiles: (files: FileList) => void;
  onDownloadBlank: () => void;
}

export function EmptyState({ onPickFiles, onDropFiles, onDownloadBlank }: EmptyStateProps) {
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
          <Sparkles className="w-3.5 h-3.5" /> ExportSO Workspace · พร้อมใช้งาน
        </div>
        <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-teal-600 to-emerald-600 text-white shadow-md shadow-teal-600/20 flex items-center justify-center mb-5">
          <FileSpreadsheet className="w-8 h-8" />
        </div>
        <h2 className="text-xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
          เริ่มต้นจัดการใบสั่งซื้อสาขา
        </h2>
        <p className="text-sm sm:text-[15px] text-zinc-500 dark:text-slate-400 mt-2.5 max-w-lg mx-auto leading-relaxed">
          ลากไฟล์มาวางได้ทุกที่บนหน้านี้ หรือเลือกไฟล์{' '}
          <span className="font-semibold text-zinc-700 dark:text-zinc-200">.xlsx, .xls</span> หรือ{' '}
          <span className="font-semibold text-zinc-700 dark:text-zinc-200">.json สำรอง</span> —
          รองรับหลาย Template พร้อมกันในครั้งเดียว
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onPickFiles}
            className="h-11 px-6 rounded-xl bg-gradient-to-r from-teal-700 to-emerald-700 hover:from-teal-800 hover:to-emerald-800 text-white text-sm font-semibold shadow-sm transition inline-flex items-center gap-2"
          >
            <UploadCloud className="w-4 h-4" />
            เลือกไฟล์อัปโหลด
          </button>
          <button
            type="button"
            onClick={onDownloadBlank}
            className="h-11 px-5 rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-zinc-50 dark:hover:bg-slate-800 text-zinc-700 dark:text-zinc-200 text-sm font-medium transition inline-flex items-center gap-2"
          >
            <FileDown className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            โหลดไฟล์เทมเพลตเปล่า (.xlsx)
          </button>
        </div>

        <div className="mt-9 pt-6 border-t border-zinc-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
          {[
            ['1', 'bg-teal-100 text-teal-800 dark:bg-teal-900/50 dark:text-teal-300', 'อัปโหลดไฟล์หลาย Template', 'รองรับโครงสร้าง ExportSO อัตโนมัติทั้ง .xlsx, .xls และ .json'],
            ['2', 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300', 'กรอกยอดเร็ว & แม่นยำ', 'ไฮไลต์แถวที่กำลังพิมพ์, ตรวจ Multiple, Undo/Redo และคำนวณ Par'],
            ['3', 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300', 'ส่งออกพร้อมใช้งานทันที', 'ข้อมูลเก็บในเครื่องของคุณเท่านั้น พร้อมส่งออกกลับเป็น Excel'],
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
