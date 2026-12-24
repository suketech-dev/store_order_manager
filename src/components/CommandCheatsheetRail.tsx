import { ChevronRight, History, Keyboard } from 'lucide-react';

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
      className="terminal-mouse-lock hidden lg:flex w-[198px] xl:w-[214px] shrink-0 flex-col border-l border-[#222222] bg-[#0a0a0a] text-[11px] select-none print:hidden font-mono"
    >
      {/* Amadeus "Go To" Rail Header */}
      <div className="px-2.5 py-1.5 border-b border-[#222222] bg-[#141414] flex items-center justify-between gap-1.5 shrink-0">
        <span className="font-bold text-white inline-flex items-center gap-1 text-[11px] tracking-wide">
          Go To · CMD
        </span>
        <ChevronRight className="w-3.5 h-3.5 text-[#737373]" aria-hidden="true" />
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto px-3 py-2.5 space-y-3 scrollbar-thin">
        {/* Subheading matching Amadeus "Show in Graphic Mode" */}
        <div className="flex items-center justify-between gap-1.5 pb-1.5 border-b border-[#1c1c1c]">
          <span className="text-[10px] text-[#a1a1a1] tracking-wide">Cryptic Reference</span>
          <span className="inline-flex items-center gap-1 text-[9px] px-1.5 py-0.5 border border-[#333333] bg-[#111111] text-[#ededed] rounded-[2px] uppercase">
            <Keyboard className="w-2.5 h-2.5" /> KB-ONLY
          </span>
        </div>

        {/* Order & Smart Qty (Requires Enter) */}
        <section className="space-y-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#a1a1a1] border-b border-[#1c1c1c] pb-0.5">
            สั่งยอด (กด ENTER)
          </div>
          <div className="space-y-1 text-zinc-300">
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">5 10 all</code>
              <span className="text-[10px] text-[#a1a1a1] truncate font-sans">แถว 5 ทุกวัน</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">#2 2m 1-5</code>
              <span className="text-[10px] text-[#a1a1a1] truncate font-sans">2×Multiple</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">5 +10 1,3</code>
              <span className="text-[10px] text-[#a1a1a1] truncate font-sans">เพิ่ม/ลด (-5)</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">5 c</code>
              <span className="text-[10px] text-[#a1a1a1] truncate font-sans">ล้างยอดแถว</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">a; b</code>
              <span className="text-[10px] text-[#a1a1a1] truncate font-sans">สั่งหลายแถว</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">1-4 10 wd</code>
              <span className="text-[10px] text-[#a1a1a1] truncate font-sans">หลายแถว (we/odd)</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">cp 1 2-5</code>
              <span className="text-[10px] text-[#a1a1a1] truncate font-sans">ก๊อปปี้วัน</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">5 fw</code>
              <span className="text-[10px] text-[#a1a1a1] truncate font-sans">เติมครบสัปดาห์</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">clr all</code>
              <span className="text-[10px] text-[#a1a1a1] truncate font-sans">ล้างทั้งแท็บ</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">round · x</code>
              <span className="text-[10px] text-[#a1a1a1] truncate font-sans">ปัด Mult/ส่งออก</span>
            </div>
          </div>
        </section>

        {/* Zero-Enter Instant Navigation & Filters */}
        <section className="space-y-1 pt-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#a1a1a1] border-b border-[#1c1c1c] pb-0.5">
            ทันที (ไม่ต้อง ENTER)
          </div>
          <div className="space-y-1 text-zinc-300">
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">Tab · F1–F7</code>
              <span className="text-[10px] text-[#a1a1a1] truncate font-sans">สลับแท็บ ( [ ] )</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">tn / tp</code>
              <span className="text-[10px] text-[#a1a1a1] truncate font-sans">สลับแท็บทันที</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">↑ / ↓ / ← / →</code>
              <span className="text-[10px] text-[#a1a1a1] truncate font-sans">เลื่อน (⇧ เร็ว)</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">g 45</code>
              <span className="text-[10px] text-[#a1a1a1] truncate font-sans">เลื่อนไปแถวสด</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">/milk</code>
              <span className="text-[10px] text-[#a1a1a1] truncate font-sans">ค้นหาสด (Esc ล้าง)</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">f m · f o</code>
              <span className="text-[10px] text-[#a1a1a1] truncate font-sans">กรองทันที (⌥M/O)</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">f all</code>
              <span className="text-[10px] text-[#a1a1a1] truncate font-sans">แสดงหมด (⌥A)</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">⌘Z / ⇧⌘Z</code>
              <span className="text-[10px] text-[#a1a1a1] truncate font-sans">Undo / Redo</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">Alt+↑ / ↓</code>
              <span className="text-[10px] text-[#a1a1a1] truncate font-sans">ประวัติคำสั่ง</span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <code className="font-bold text-white">ชื่อ + Tab</code>
              <span className="text-[10px] text-[#a1a1a1] truncate font-sans">เติม #Line</span>
            </div>
          </div>
        </section>

        {/* Recent Executed Feed */}
        {recentCommands.length > 0 && (
          <section className="space-y-1 pt-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#a1a1a1] border-b border-[#1c1c1c] pb-0.5 inline-flex items-center gap-1 w-full">
              <History className="w-3 h-3" /> LOG ล่าสุด
            </div>
            <div className="space-y-1">
              {recentCommands.slice(0, 4).map((item, idx) => (
                <div
                  key={`${item.raw}-${idx}`}
                  className="px-1.5 py-1 bg-[#111111] rounded-[2px] border border-[#242424]"
                >
                  <div className="text-[10px] font-bold text-white truncate">&gt; {item.raw}</div>
                  <div className="text-[10px] text-[#a1a1a1] truncate font-sans">{item.summary}</div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      <div className="px-2.5 py-1.5 border-t border-[#222222] bg-[#080808] text-[10px] text-[#a1a1a1] flex items-center justify-between shrink-0">
        <span>? โพยทันที</span>
        <span className="font-bold text-white">⌘K เปิด/ปิด</span>
      </div>
    </aside>
  );
}
