import { Keyboard, Terminal } from 'lucide-react';

export interface RecentCommandItem {
  raw: string;
  summary: string;
}

interface CommandCheatsheetRailProps {
  recentCommands?: RecentCommandItem[];
}

export function CommandCheatsheetRail(_props: CommandCheatsheetRailProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="OrderDesk Command Reference"
      className="terminal-mouse-lock fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-[2px] p-4 select-none font-mono print:hidden"
    >
      <div className="w-full max-w-[820px] rounded-none border border-[#2f2f35] bg-[#09090b] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-4 py-2.5 border-b border-[#222228] bg-[#111114] flex items-center justify-between gap-2">
          <span className="font-bold text-white inline-flex items-center gap-2 text-[12px]">
            <Terminal className="w-4 h-4 text-emerald-400" aria-hidden="true" />
            OrderDesk · คู่มือคำสั่ง (Command Reference)
          </span>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[12px] px-2 py-0.5 border border-[#33333b] bg-[#0d0d10] text-[#d4d4d8] rounded-none uppercase">
              <Keyboard className="w-3 h-3 text-emerald-400" /> KB-ONLY
            </span>
            <span className="text-[12px] px-2 py-0.5 bg-emerald-400 text-black font-bold rounded-none">
              ? / ESC ปิด
            </span>
          </div>
        </div>

        {/* 2-Column Command Matrix with Thai Descriptions */}
        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-6 text-[12px]">
          <section className="space-y-2">
            <div className="text-[12px] font-bold uppercase text-emerald-400 border-b border-[#222228] pb-1">
              สั่งซื้อและแก้ไข (กด Enter)
            </div>
            <div className="space-y-1.5 text-zinc-300">
              <div className="flex items-baseline justify-between gap-3">
                <code className="uppercase font-bold text-emerald-300 shrink-0">#5 10 all</code>
                <span className="text-[12px] text-[#a1a1aa] font-sans text-right">ใส่จำนวนแถว 5 ทุกวัน</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="uppercase font-bold text-emerald-300 shrink-0">#2 2m 1-5</code>
                <span className="text-[12px] text-[#a1a1aa] font-sans text-right">สั่ง 2 เท่าของ Multiple วันที่ 1–5</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="uppercase font-bold text-emerald-300 shrink-0">5 +10 1,3</code>
                <span className="text-[12px] text-[#a1a1aa] font-sans text-right">บวก/ลบจำนวนเดิม (ใช้ -5 ได้)</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="uppercase font-bold text-emerald-300 shrink-0">1-4 10 wd</code>
                <span className="text-[12px] text-[#a1a1aa] font-sans text-right">สั่งหลายแถวพร้อมกัน</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="uppercase font-bold text-sky-300 shrink-0">cp 1 2-5</code>
                <span className="text-[12px] text-[#a1a1aa] font-sans text-right">คัดลอกยอดวันที่ 1 ไปวันที่ 2–5</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="uppercase font-bold text-sky-300 shrink-0">5 fw</code>
                <span className="text-[12px] text-[#a1a1aa] font-sans text-right">เติมยอดวันแรกให้ครบทั้งสัปดาห์</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="uppercase font-bold text-rose-300 shrink-0">5 c · clr all</code>
                <span className="text-[12px] text-[#a1a1aa] font-sans text-right">ล้างแถวเดียว / ล้างทั้งเทมเพลต</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="uppercase font-bold text-white shrink-0">a; b</code>
                <span className="text-[12px] text-[#a1a1aa] font-sans text-right">รันหลายคำสั่งพร้อมกันด้วย ;</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="uppercase font-bold text-amber-300 shrink-0">round</code>
                <span className="text-[12px] text-[#a1a1aa] font-sans text-right">ปัดจำนวนที่ผิด Multiple อัตโนมัติ</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="uppercase font-bold text-emerald-300 shrink-0">x · exp</code>
                <span className="text-[12px] text-[#a1a1aa] font-sans text-right">เปิดหน้าตรวจสอบและส่งออกไฟล์</span>
              </div>
            </div>
          </section>

          <section className="space-y-2">
            <div className="text-[12px] font-bold uppercase text-sky-400 border-b border-[#222228] pb-1">
              นำทาง, กรองข้อมูล และระบบ
            </div>
            <div className="space-y-1.5 text-zinc-300">
              <div className="flex items-baseline justify-between gap-3">
                <code className="uppercase font-bold text-white shrink-0">F1–F12 · t &lt;id&gt;</code>
                <span className="text-[12px] text-[#a1a1aa] font-sans text-right">สลับไปยังเทมเพลตที่ต้องการ</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="uppercase font-bold text-white shrink-0">Tab / ⇧Tab · tn / tp</code>
                <span className="text-[12px] text-[#a1a1aa] font-sans text-right">ไปเทมเพลตถัดไป / ก่อนหน้า</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="uppercase font-bold text-white shrink-0">↑ ↓ ← →</code>
                <span className="text-[12px] text-[#a1a1aa] font-sans text-right">เลื่อนตาราง (กด ⇧ เลื่อนเร็วขึ้น)</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="uppercase font-bold text-white shrink-0">#5 · g 45</code>
                <span className="text-[12px] text-[#a1a1aa] font-sans text-right">ไฮไลต์ / กระโดดไปแถวที่ระบุ</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="uppercase font-bold text-amber-300 shrink-0">/คำค้น</code>
                <span className="text-[12px] text-[#a1a1aa] font-sans text-right">ค้นหาสดในตาราง (Esc เพื่อล้าง)</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="uppercase font-bold text-sky-300 shrink-0">gr &lt;ชื่อ&gt; · gr all</code>
                <span className="text-[12px] text-[#a1a1aa] font-sans text-right">กรองตาม Group / แสดงทุกกลุ่ม</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="uppercase font-bold text-amber-300 shrink-0">f m · f o · f all</code>
                <span className="text-[12px] text-[#a1a1aa] font-sans text-right">ผิด Mult / เฉพาะที่สั่ง / ล้างกรอง</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="uppercase font-bold text-white shrink-0">u / r · ⌘Z / ⇧⌘Z</code>
                <span className="text-[12px] text-[#a1a1aa] font-sans text-right">ย้อนกลับ (Undo) / ทำซ้ำ (Redo)</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="uppercase font-bold text-white shrink-0">Alt+↑ / Alt+↓</code>
                <span className="text-[12px] text-[#a1a1aa] font-sans text-right">เรียกดูคำสั่งที่เคยพิมพ์</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="uppercase font-bold text-white shrink-0">? · Esc</code>
                <span className="text-[12px] text-[#a1a1aa] font-sans text-right">เปิด/ปิดคู่มือ หรือยกเลิกคำค้น</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <code className="uppercase font-bold text-rose-300 shrink-0">exit · quit · so</code>
                <span className="text-[12px] text-[#a1a1aa] font-sans text-right">ปิดเซสชัน / กลับหน้า Home</span>
              </div>
            </div>
          </section>
        </div>

        {/* Day Selector Reference Strip */}
        <div className="px-4 py-2.5 border-t border-[#222228] bg-[#0b0b0e]">
          <div className="text-[12px] font-bold uppercase text-amber-300 mb-1.5">
            รูปแบบการระบุวัน (Day Selector)
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px]">
            <span><code className="uppercase font-bold text-white">all</code> <span className="text-[#9e9ea6] font-sans">ทุกวัน</span></span>
            <span><code className="uppercase font-bold text-white">1</code> <span className="text-[#9e9ea6] font-sans">วันเดียว</span></span>
            <span><code className="uppercase font-bold text-white">1,3,5</code> <span className="text-[#9e9ea6] font-sans">เลือกหลายวัน</span></span>
            <span><code className="uppercase font-bold text-white">1-5</code> <span className="text-[#9e9ea6] font-sans">ช่วงวัน</span></span>
            <span><code className="uppercase font-bold text-emerald-300">wd</code> <span className="text-[#9e9ea6] font-sans">จ.–ศ.</span></span>
            <span><code className="uppercase font-bold text-emerald-300">we</code> <span className="text-[#9e9ea6] font-sans">ส.–อา.</span></span>
            <span><code className="uppercase font-bold text-sky-300">odd</code> <span className="text-[#9e9ea6] font-sans">วันคี่</span></span>
            <span><code className="uppercase font-bold text-sky-300">even</code> <span className="text-[#9e9ea6] font-sans">วันคู่</span></span>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-2 border-t border-[#222228] bg-[#060608] text-[12px] text-[#9a9aa2] flex items-center justify-between gap-2">
          <span>กด ? หรือ ESC เพื่อปิด · สั่งหลายขั้นตอนในคำสั่งเดียวด้วย ;</span>
          <span className="font-semibold text-rose-300">พิมพ์ EXIT / QUIT / SO เพื่อปิดเซสชัน</span>
        </div>
      </div>
    </div>
  );
}
