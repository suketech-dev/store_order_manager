import { History, Keyboard, Terminal } from 'lucide-react';

export interface RecentCommandItem {
  raw: string;
  summary: string;
}

interface CommandCheatsheetRailProps {
  recentCommands: RecentCommandItem[];
}

export function CommandCheatsheetRail({ recentCommands }: CommandCheatsheetRailProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="โพยคำสั่ง Order Terminal"
      className="terminal-mouse-lock fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-[2px] p-4 select-none font-mono print:hidden"
    >
      <div className="w-full max-w-[680px] rounded-lg border border-[#2f2f2f] bg-[#0a0a0a] shadow-2xl overflow-hidden">
        {/* Amadeus Pop-up Header */}
        <div className="px-4 py-2.5 border-b border-[#222222] bg-[#141414] flex items-center justify-between gap-2">
          <span className="font-bold text-white inline-flex items-center gap-2 text-[13px] tracking-wide">
            <Terminal className="w-4 h-4 text-white" aria-hidden="true" />
            Command Reference · Cryptic Shell
          </span>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 border border-[#333333] bg-[#0d0d0d] text-[#ededed] rounded-[2px] uppercase">
              <Keyboard className="w-3 h-3" /> KB-ONLY
            </span>
            <span className="text-[10.5px] px-2 py-0.5 bg-white text-black font-bold rounded-[2px]">
              ? / ESC ปิด
            </span>
          </div>
        </div>

        {/* Spacious 2-Column Command Matrix */}
        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-5 text-[12px]">
          {/* Order & Smart Qty (Requires Enter) */}
          <section className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-white border-b border-[#242424] pb-1">
              สั่งยอด (กด ENTER)
            </div>
            <div className="space-y-1.5 text-zinc-300">
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">#5 10 all</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">แถว 5 ทุกวัน</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">#2 2m 1-5</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">2×Multiple</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">5 +10 1,3</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">เพิ่ม/ลด (-5)</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">1-4 10 wd</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">หลายแถว (we/odd/even)</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">cp 1 2-5</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">ก๊อปปี้วัน</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">5 fw</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">เติมครบสัปดาห์</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">5 c · clr all</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">ล้างแถว / ทั้งแท็บ</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">a; b</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">สั่งหลายคำสั่งรวด</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">round · x · exp</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">ปัด Mult / ส่งออก</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">imp · gui</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">นำเข้าไฟล์ / กลับ GUI</span>
              </div>
            </div>
          </section>

          {/* Zero-Enter Instant Navigation & Filters */}
          <section className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-white border-b border-[#242424] pb-1">
              ทันที (ไม่ต้อง ENTER)
            </div>
            <div className="space-y-1.5 text-zinc-300">
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">F1–F12</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">สลับไฟล์ตรงทันที</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">Tab / ⇧Tab</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">สลับไฟล์ถัดไป/ก่อน</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">tn / tp</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">สลับแท็บทันที</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">↑ / ↓ / ← / →</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">เลื่อน (⇧ เร็วขึ้น)</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">#5 · g 45</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">ไฮไลต์ / กระโดดแถว</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">/milk</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">ค้นหาสด (Esc ล้าง)</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">f m · f o · f all</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">กรองสด (⌥M/O/A)</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">⌘Z / ⇧⌘Z</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">Undo / Redo</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">Alt+↑ / ↓</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">ประวัติคำสั่งเก่า</span>
              </div>
            </div>
          </section>
        </div>

        {/* Recent Executed Strip */}
        {recentCommands.length > 0 && (
          <div className="px-4 py-2.5 border-t border-[#1e1e1e] bg-[#080808]">
            <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#8a8a8a] mb-1.5 inline-flex items-center gap-1.5">
              <History className="w-3 h-3" /> LOG ล่าสุด
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
              {recentCommands.slice(0, 3).map((item, idx) => (
                <div
                  key={`${item.raw}-${idx}`}
                  className="px-2 py-1 bg-[#111111] rounded-[2px] border border-[#242424]"
                >
                  <div className="text-[11px] font-bold text-white truncate">&gt; {item.raw}</div>
                  <div className="text-[10.5px] text-[#9a9a9a] truncate font-sans">{item.summary}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="px-4 py-2 border-t border-[#222222] bg-[#080808] text-[11px] text-[#9a9a9a] flex items-center justify-between">
          <span>กด ? หรือ ESC เพื่อปิดโพยและคีย์ต่อทันที</span>
          <span className="font-bold text-white">⌘K เปิด/ปิด Command Mode</span>
        </div>
      </div>
    </div>
  );
}
