export interface RecentCommandItem {
  raw: string;
  summary: string;
}

interface CommandCheatsheetRailProps {
  recentCommands?: RecentCommandItem[];
}

export function CommandCheatsheetRail({ recentCommands = [] }: CommandCheatsheetRailProps) {
  return (
    <div
      aria-label="OrderDesk Command Reference"
      className="terminal-mouse-lock flex-1 min-h-0 flex flex-col bg-[#000000] text-[#ededed] text-xs font-mono select-none overflow-hidden print:hidden"
    >
      {/* Sub-header matching TerminalExportView (NO ICON) */}
      <div className="shrink-0 px-3 py-1.5 border-b border-[#262626] bg-[#050505] flex flex-wrap items-center justify-between gap-2 uppercase">
        <span className="font-bold text-white truncate">
          COMMAND REFERENCE · คู่มือคำสั่ง (2-CHAR)
        </span>
        <span className="text-[#a1a1a1] font-bold">
          กด ? / RF / ESC เพื่อกลับตาราง
        </span>
      </div>

      {/* Pure Monochrome 3-Column Reference */}
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar p-3 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Column 1: Order & Edit */}
          <section className="border border-[#262626] bg-[#000000] p-3 space-y-2 rounded-none">
            <div className="font-bold text-white border-b border-[#262626] pb-1 uppercase">
              สั่งซื้อ / แก้ไข
            </div>
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <code className="font-bold text-white shrink-0">#5 10 ALL</code>
                <span className="text-[#a1a1a1] text-right">สั่งแถว 5 ทุกวัน</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="font-bold text-white shrink-0">5 2M 1-5</code>
                <span className="text-[#a1a1a1] text-right">2× Mult วัน 1–5</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="font-bold text-white shrink-0">5 +10 1,3</code>
                <span className="text-[#a1a1a1] text-right">บวก/ลบจำนวนเดิม</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="font-bold text-white shrink-0">1-4 10 WD</code>
                <span className="text-[#a1a1a1] text-right">สั่งหลายแถว</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="font-bold text-white shrink-0">5 C</code>
                <span className="text-[#a1a1a1] text-right">ล้างแถว 5</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="font-bold text-white shrink-0">CP 1 2-5</code>
                <span className="text-[#a1a1a1] text-right">คัดลอกวัน 1→2-5</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="font-bold text-white shrink-0">FW 5</code>
                <span className="text-[#a1a1a1] text-right">เติมทั้งสัปดาห์</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="font-bold text-white shrink-0">RM</code>
                <span className="text-[#a1a1a1] text-right">ปัด Mult อัตโนมัติ</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="font-bold text-white shrink-0">A; B</code>
                <span className="text-[#a1a1a1] text-right">หลายคำสั่งด้วย ;</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="font-bold text-white shrink-0">UD / RD</code>
                <span className="text-[#a1a1a1] text-right">UNDO / REDO</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="font-bold text-white shrink-0">CL</code>
                <span className="text-[#a1a1a1] text-right">ล้างยอดเทมเพลต</span>
              </div>
            </div>
          </section>

          {/* Column 2: Navigation & Filter */}
          <section className="border border-[#262626] bg-[#000000] p-3 space-y-2 rounded-none">
            <div className="font-bold text-white border-b border-[#262626] pb-1 uppercase">
              นำทาง &amp; กรองข้อมูล
            </div>
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <code className="font-bold text-white shrink-0">OR / EP</code>
                <span className="text-[#a1a1a1] text-right">สลับ ORDER / EXPORT</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="font-bold text-white shrink-0">TN / TP</code>
                <span className="text-[#a1a1a1] text-right">เทมเพลตถัดไป/ก่อน</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="font-bold text-white shrink-0">GT A1.6</code>
                <span className="text-[#a1a1a1] text-right">ไปเทมเพลต ID</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="font-bold text-white shrink-0">F1 – F12</code>
                <span className="text-[#a1a1a1] text-right">กระโดดเทมเพลต 1–12</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="font-bold text-white shrink-0">GL 45</code>
                <span className="text-[#a1a1a1] text-right">กระโดดไปแถว 45</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="font-bold text-white shrink-0">PN / PP</code>
                <span className="text-[#a1a1a1] text-right">เลื่อนหน้าลง/ขึ้น</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="font-bold text-white shrink-0">SR คำค้น</code>
                <span className="text-[#a1a1a1] text-right">ค้นหา SKU/ชื่อ</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="font-bold text-white shrink-0">GR ชื่อ</code>
                <span className="text-[#a1a1a1] text-right">กรอง GROUP / ALL</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="font-bold text-white shrink-0">FM / FO / FA</code>
                <span className="text-[#a1a1a1] text-right">ผิด / สั่ง / ล้าง</span>
              </div>
            </div>
          </section>

          {/* Column 3: Export, System & Day Selectors */}
          <section className="border border-[#262626] bg-[#000000] p-3 space-y-2 flex flex-col justify-between rounded-none">
            <div className="space-y-2">
              <div className="font-bold text-white border-b border-[#262626] pb-1 uppercase">
                ส่งออก &amp; ระบบ
              </div>
              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-3">
                  <code className="font-bold text-white shrink-0">ES</code>
                  <span className="text-[#a1a1a1] text-right">ส่งออก .XLSX แยกไฟล์</span>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <code className="font-bold text-white shrink-0">EZ</code>
                  <span className="text-[#a1a1a1] text-right">ส่งออก .ZIP รวมไฟล์</span>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <code className="font-bold text-white shrink-0">? / RF</code>
                  <span className="text-[#a1a1a1] text-right">สลับคู่มือคำสั่ง</span>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <code className="font-bold text-white shrink-0">EX</code>
                  <span className="text-[#a1a1a1] text-right">กลับหน้า HOME</span>
                </div>
              </div>
            </div>

            <div className="space-y-1.5 pt-3 border-t border-[#262626]">
              <div className="font-bold text-white uppercase">รหัสวัน (DAY)</div>
              <div className="grid grid-cols-2 gap-1.5 text-[#a1a1a1]">
                <div><code className="text-white font-bold">ALL</code> ทุกวัน</div>
                <div><code className="text-white font-bold">WD</code> จันทร์–ศุกร์</div>
                <div><code className="text-white font-bold">WE</code> เสาร์–อาทิตย์</div>
                <div><code className="text-white font-bold">ODD/EVEN</code> คี่/คู่</div>
              </div>
            </div>
          </section>
        </div>

        {/* Recent Commands Bar */}
        {recentCommands.length > 0 && (
          <section className="border border-[#262626] bg-[#050505] px-3 py-2 space-y-1.5 rounded-none">
            <div className="font-bold text-[#a1a1a1] uppercase">คำสั่งล่าสุด</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {recentCommands.slice(0, 6).map((item, idx) => (
                <div key={`${item.raw}-${idx}`} className="flex items-baseline justify-between gap-2 border border-[#222222] bg-[#000000] px-2.5 py-1 truncate rounded-none">
                  <code className="text-white font-bold truncate">{item.raw}</code>
                  <span className="text-[#8a8a8a] truncate text-right">{item.summary}</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Footer Strip */}
      <div className="shrink-0 px-3 py-1.5 border-t border-[#262626] bg-[#050505] text-[#8a8a8a] flex flex-wrap items-center justify-between gap-2 uppercase">
        <span>KB-ONLY 100% · TAB สลับเทมเพลต · ↑↓ เลื่อนตาราง</span>
        <span className="text-white font-bold">EX = HOME · ? / RF / ESC = กลับหน้างาน</span>
      </div>
    </div>
  );
}
