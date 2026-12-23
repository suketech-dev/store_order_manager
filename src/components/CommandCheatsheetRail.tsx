import { BookOpen, History, X } from 'lucide-react';

export interface RecentCommandItem {
  raw: string;
  summary: string;
}

interface CommandCheatsheetRailProps {
  recentCommands: RecentCommandItem[];
  onClose: () => void;
}

export function CommandCheatsheetRail({ recentCommands, onClose }: CommandCheatsheetRailProps) {
  return (
    <aside
      aria-label="โพยคำสั่ง Order Mode"
      className="hidden lg:flex w-[210px] xl:w-[228px] shrink-0 flex-col border-l border-zinc-200 dark:border-slate-800 bg-zinc-50/95 dark:bg-[#0e151f] text-[11px] select-none print:hidden"
    >
      <div className="px-2.5 py-2 border-b border-zinc-200 dark:border-slate-800 flex items-center justify-between gap-1.5 shrink-0">
        <span className="font-semibold text-teal-700 dark:text-teal-400 inline-flex items-center gap-1.5 text-xs">
          <BookOpen className="w-3.5 h-3.5" /> โพยคำสั่ง
        </span>
        <button
          type="button"
          onClick={onClose}
          title="ซ่อนโพยคำสั่ง (พิมพ์ ? เพื่อเปิด/ปิด)"
          className="p-0.5 rounded hover:bg-zinc-200 dark:hover:bg-slate-800 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto px-2.5 py-2 space-y-2.5 scrollbar-thin">
        {/* Order & Smart Qty */}
        <section className="space-y-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-600 dark:text-slate-300">
            สั่งยอด (Qty)
          </div>
          <div className="space-y-1 text-zinc-600 dark:text-zinc-300">
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-mono font-semibold text-teal-700 dark:text-teal-300">5 10 all</code>
              <span className="text-[10px] text-zinc-600 dark:text-slate-300 truncate">แถว 5 ทุกวัน</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-mono font-semibold text-teal-700 dark:text-teal-300">#2 2m 1-5</code>
              <span className="text-[10px] text-zinc-600 dark:text-slate-300 truncate">2×Multiple</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-mono font-semibold text-teal-700 dark:text-teal-300">5 +10 1,3</code>
              <span className="text-[10px] text-zinc-600 dark:text-slate-300 truncate">เพิ่ม/ลด (-5)</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-mono font-semibold text-teal-700 dark:text-teal-300">5 c</code>
              <span className="text-[10px] text-zinc-600 dark:text-slate-300 truncate">ล้างยอดแถว</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-mono font-semibold text-teal-700 dark:text-teal-300">a; b</code>
              <span className="text-[10px] text-zinc-600 dark:text-slate-300 truncate">สั่งหลายแถว</span>
            </div>
          </div>
        </section>

        {/* Navigation & Filters */}
        <section className="space-y-1 pt-2 border-t border-zinc-200/80 dark:border-slate-800/80">
          <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-600 dark:text-slate-300">
            แท็บ & ตัวกรอง
          </div>
          <div className="space-y-1 text-zinc-600 dark:text-zinc-300">
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-mono font-semibold text-sky-700 dark:text-sky-300">t f1.8</code>
              <span className="text-[10px] text-zinc-600 dark:text-slate-300 truncate">สลับแท็บ</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-mono font-semibold text-sky-700 dark:text-sky-300">tn / tp</code>
              <span className="text-[10px] text-zinc-600 dark:text-slate-300 truncate">ถัดไป/ก่อนหน้า</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-mono font-semibold text-sky-700 dark:text-sky-300">/milk</code>
              <span className="text-[10px] text-zinc-600 dark:text-slate-300 truncate">ค้นหา (/ ล้าง)</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-mono font-semibold text-sky-700 dark:text-sky-300">f m · f o</code>
              <span className="text-[10px] text-zinc-600 dark:text-slate-300 truncate">ผิด Mult/ที่สั่ง</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-mono font-semibold text-sky-700 dark:text-sky-300">f all</code>
              <span className="text-[10px] text-zinc-600 dark:text-slate-300 truncate">แสดงทั้งหมด</span>
            </div>
          </div>
        </section>

        {/* Quick Actions */}
        <section className="space-y-1 pt-2 border-t border-zinc-200/80 dark:border-slate-800/80">
          <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-600 dark:text-slate-300">
            คำสั่งด่วน
          </div>
          <div className="space-y-1 text-zinc-600 dark:text-zinc-300">
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-mono font-semibold text-amber-700 dark:text-amber-300">u / r</code>
              <span className="text-[10px] text-zinc-600 dark:text-slate-300 truncate">Undo / Redo</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-mono font-semibold text-amber-700 dark:text-amber-300">round</code>
              <span className="text-[10px] text-zinc-600 dark:text-slate-300 truncate">ปัด Multiple</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-mono font-semibold text-emerald-700 dark:text-emerald-300">x</code>
              <span className="text-[10px] text-zinc-600 dark:text-slate-300 truncate">ส่งออก ZIP</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-mono font-semibold text-zinc-700 dark:text-zinc-200">ชื่อ + Tab</code>
              <span className="text-[10px] text-zinc-600 dark:text-slate-300 truncate">เติม #Line</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-mono font-semibold text-zinc-700 dark:text-zinc-200">↑ / ↓</code>
              <span className="text-[10px] text-zinc-600 dark:text-slate-300 truncate">คำสั่งล่าสุด</span>
            </div>
          </div>
        </section>

        {/* Recent Executed Feed */}
        {recentCommands.length > 0 && (
          <section className="space-y-1 pt-2 border-t border-zinc-200/80 dark:border-slate-800/80">
            <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-600 dark:text-slate-300 inline-flex items-center gap-1">
              <History className="w-3 h-3" /> ล่าสุด
            </div>
            <div className="space-y-1">
              {recentCommands.slice(0, 4).map((item, idx) => (
                <div
                  key={`${item.raw}-${idx}`}
                  className="px-1.5 py-1 rounded bg-white dark:bg-slate-900/80 border border-zinc-200/80 dark:border-slate-800"
                >
                  <div className="font-mono text-[10px] text-teal-700 dark:text-teal-300 truncate">{item.raw}</div>
                  <div className="text-[10px] text-zinc-600 dark:text-slate-300 truncate">{item.summary}</div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      <div className="px-2.5 py-1.5 border-t border-zinc-200 dark:border-slate-800 text-[10px] text-zinc-600 dark:text-slate-300 flex items-center justify-between shrink-0">
        <span>พิมพ์ ? ซ่อน/แสดง</span>
        <span className="font-mono">Esc ออก</span>
      </div>
    </aside>
  );
}
