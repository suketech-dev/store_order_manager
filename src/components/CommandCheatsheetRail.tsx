import { BookOpen, History, Keyboard } from 'lucide-react';

export interface RecentCommandItem {
  raw: string;
  summary: string;
}

interface CommandCheatsheetRailProps {
  recentCommands: RecentCommandItem[];
}

export function CommandCheatsheetRail({ recentCommands }: CommandCheatsheetRailProps) {
  return (
    <aside
      aria-label="โพยคำสั่ง Order Terminal"
      className="terminal-mouse-lock hidden lg:flex w-[196px] xl:w-[210px] shrink-0 flex-col border-l border-[#262626] bg-[#0a0a0a] text-[11px] select-none print:hidden"
    >
      <div className="px-2.5 py-2 border-b border-[#262626] flex items-center justify-between gap-1.5 shrink-0">
        <span className="font-bold text-white inline-flex items-center gap-1.5 text-[11px] tracking-wider uppercase">
          <BookOpen className="w-3.5 h-3.5 text-zinc-300" /> CMD REF
        </span>
        <span className="inline-flex items-center gap-1 text-[9px] px-1.5 py-0.5 border border-[#333333] bg-[#111111] text-[#ededed] rounded-md uppercase">
          <Keyboard className="w-2.5 h-2.5" /> KB-ONLY
        </span>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto px-3 py-2.5 space-y-3 scrollbar-thin">
        {/* Order & Smart Qty */}
        <section className="space-y-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#a1a1a1] border-b border-[#1f1f1f] pb-0.5">
            สั่งยอด (QTY)
          </div>
          <div className="space-y-1 text-zinc-300">
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">5 10 all</code>
              <span className="text-[10px] text-[#a1a1a1] truncate">แถว 5 ทุกวัน</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">#2 2m 1-5</code>
              <span className="text-[10px] text-[#a1a1a1] truncate">2×Multiple</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">5 +10 1,3</code>
              <span className="text-[10px] text-[#a1a1a1] truncate">เพิ่ม/ลด (-5)</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">5 c</code>
              <span className="text-[10px] text-[#a1a1a1] truncate">ล้างยอดแถว</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">a; b</code>
              <span className="text-[10px] text-[#a1a1a1] truncate">สั่งหลายแถว</span>
            </div>
          </div>
        </section>

        {/* Navigation & Scroll (100% Keyboard) */}
        <section className="space-y-1 pt-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#a1a1a1] border-b border-[#1f1f1f] pb-0.5">
            นำทาง & เลื่อนตาราง
          </div>
          <div className="space-y-1 text-zinc-300">
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">↑ / ↓ / ← / →</code>
              <span className="text-[10px] text-[#a1a1a1] truncate">เลื่อนตาราง</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">PgUp/PgDn</code>
              <span className="text-[10px] text-[#a1a1a1] truncate">เลื่อนทีละหน้า</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">Alt+↑ / ↓</code>
              <span className="text-[10px] text-[#a1a1a1] truncate">คำสั่งล่าสุด</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">g 45</code>
              <span className="text-[10px] text-[#a1a1a1] truncate">กระโดดไปแถว</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">pn / pp</code>
              <span className="text-[10px] text-[#a1a1a1] truncate">หน้าถัดไป/ก่อน</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">t f1.8</code>
              <span className="text-[10px] text-[#a1a1a1] truncate">สลับแท็บ</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">tn / tp</code>
              <span className="text-[10px] text-[#a1a1a1] truncate">แท็บถัดไป/ก่อน</span>
            </div>
          </div>
        </section>

        {/* Filter & Quick Actions */}
        <section className="space-y-1 pt-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#a1a1a1] border-b border-[#1f1f1f] pb-0.5">
            กรอง & คำสั่งระบบ
          </div>
          <div className="space-y-1 text-zinc-300">
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">/milk</code>
              <span className="text-[10px] text-[#a1a1a1] truncate">ค้นหา (/ ล้าง)</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">f m · f o</code>
              <span className="text-[10px] text-[#a1a1a1] truncate">ผิด Mult/ที่สั่ง</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">f all</code>
              <span className="text-[10px] text-[#a1a1a1] truncate">แสดงทั้งหมด</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">u / r</code>
              <span className="text-[10px] text-[#a1a1a1] truncate">Undo / Redo</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">round</code>
              <span className="text-[10px] text-[#a1a1a1] truncate">ปัด Multiple</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">x</code>
              <span className="text-[10px] text-[#a1a1a1] truncate">ส่งออก ZIP</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">ชื่อ + Tab</code>
              <span className="text-[10px] text-[#a1a1a1] truncate">เติม #Line</span>
            </div>
          </div>
        </section>

        {/* Recent Executed Feed */}
        {recentCommands.length > 0 && (
          <section className="space-y-1 pt-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#a1a1a1] border-b border-[#1f1f1f] pb-0.5 inline-flex items-center gap-1 w-full">
              <History className="w-3 h-3" /> LOG ล่าสุด
            </div>
            <div className="space-y-1">
              {recentCommands.slice(0, 4).map((item, idx) => (
                <div
                  key={`${item.raw}-${idx}`}
                  className="px-1.5 py-1 bg-[#111111] rounded-md border border-[#262626]"
                >
                  <div className="text-[10px] font-bold text-white truncate">&gt; {item.raw}</div>
                  <div className="text-[10px] text-[#a1a1a1] truncate">{item.summary}</div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      <div className="px-2.5 py-1.5 border-t border-[#262626] text-[10px] text-zinc-300 flex items-center justify-between shrink-0">
        <span>? ซ่อน/แสดง</span>
        <span className="font-bold text-white">⌘K / ESC ปิด</span>
      </div>
    </aside>
  );
}
