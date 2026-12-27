export interface RecentCommandItem {
  raw: string;
  summary: string;
}

interface CommandCheatsheetRailProps {
  recentCommands?: RecentCommandItem[];
}

type Row = [cmd: string, desc: string];

const GROUPS: { title: string; rows: Row[] }[] = [
  {
    title: 'สั่งซื้อ',
    rows: [
      ['#5 10 AL', 'สั่งแถว 5 ทุกวัน'],
      ['5 2M 1-5', '2× MULT วัน 1–5'],
      ['5 +10 1,3', 'บวก/ลบจำนวนเดิม'],
      ['1-4 10 WD', 'สั่งหลายแถว'],
      ['A; B', 'หลายคำสั่งด้วย ;'],
    ],
  },
  {
    title: 'แก้ไข',
    rows: [
      ['5 CR', 'ล้างแถว 5'],
      ['CL', 'ล้างยอดเทมเพลต'],
      ['CP 1 2-5', 'คัดลอกวัน 1→2-5'],
      ['FW 5', 'เติมทั้งสัปดาห์'],
      ['RM', 'ปัด MULT อัตโนมัติ'],
      ['UD / RD', 'UNDO / REDO'],
    ],
  },
  {
    title: 'นำทาง',
    rows: [
      ['OR', 'หน้า ORDER'],
      ['TN / TP', 'เทมเพลตถัดไป / ก่อน'],
      ['GT A1.6', 'ไปเทมเพลต ID'],
      ['F1 – F12', 'กระโดดเทมเพลต 1–12'],
      ['GL 45', 'กระโดดไปแถว 45'],
      ['PN / PP', 'เลื่อนหน้าลง / ขึ้น'],
    ],
  },
  {
    title: 'กรองข้อมูล',
    rows: [
      ['SR คำค้น', 'ค้นหา SKU / ชื่อ'],
      ['GR ชื่อ', 'กรอง GROUP / ALL'],
      ['FM', 'แถวที่ MULT ผิด'],
      ['FO', 'แถวที่สั่งแล้ว'],
      ['FA', 'ล้างตัวกรอง'],
    ],
  },
  {
    title: 'ระบบ / คีย์ลัด',
    rows: [
      ['?', 'เปิด / ปิดคู่มือ'],
      ['PR', 'หน้า PRESETS'],
      ['PA', 'หน้า PAR LEVEL'],
      ['HI', 'หน้า SNAPSHOTS'],
      ['PA: #5 10 2', 'ตั้ง PAR / ON HAND'],
      ['PA: AP / D1-7', 'ลงวันเป้าหมาย'],
      ['PR/HI: SV/LD/DL', 'บันทึก / โหลด / ลบ'],
      ['EX', 'กลับหน้า HOME'],
      ['Cmd/Ctrl+K', 'สลับ GUI ↔ CMD'],
      ['[ / ]', 'เทมเพลตก่อน / ถัดไป'],
      ['Shift+↑/↓', 'เลื่อนดูแถว'],
    ],
  },
  {
    title: 'รหัสวัน',
    rows: [
      ['AL', 'ทุกวัน'],
      ['WD', 'จันทร์–ศุกร์'],
      ['WE', 'เสาร์–อาทิตย์'],
      ['OD / EV', 'คี่ / คู่'],
    ],
  },
];

function Section({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <section>
      <div className="h-6 font-semibold text-[#94a3b8]">{title}</div>
      {rows.map(([cmd, desc]) => (
        <div key={cmd} className="h-6 grid grid-cols-[112px_1fr] items-center gap-3">
          <code className="font-bold text-[#f1f5f9] whitespace-nowrap">{title === 'รหัสวัน' || /Cmd|Shift|\[/.test(cmd) ? cmd : `[${cmd}]`}</code>
          <span className="text-[#cbd5e1] truncate">{desc}</span>
        </div>
      ))}
    </section>
  );
}

export function CommandCheatsheetRail(_props: CommandCheatsheetRailProps) {
  return (
    <div
      aria-label="OrderDesk Command Reference"
      className="terminal-mouse-lock flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 py-3 bg-[#000000] text-[#f1f5f9] text-xs font-mono uppercase select-none print:hidden"
    >
      <div className="pb-4 flex items-center justify-between gap-4 border-b border-[#30363d] mb-4">
        <span className="font-bold text-[#f1f5f9]">คู่มือคำสั่ง</span>
        <span className="text-[#94a3b8]">? / ESC กลับ</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-x-10 gap-y-5">
        {GROUPS.map((g) => (
          <Section key={g.title} {...g} />
        ))}
      </div>
    </div>
  );
}
