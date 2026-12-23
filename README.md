# Store Order Management System (ExportSO) v3.0 — Vite + React + TypeScript

เว็บแอปพลิเคชันจัดการใบสั่งซื้อสาขาแบบ Modular Frontend พัฒนาด้วย **Vite + React 18 + TypeScript + Tailwind CSS** รองรับการทำงานแบบ Empty-State ก่อนอัปโหลดไฟล์ และ Deploy ขึ้น Vercel ได้ทันที

## ฟีเจอร์หลัก
- หน้าแรกแบบ **Empty State** พร้อม **Drag & Drop** รองรับ `.xlsx`, `.xls` และ `.json` (อัปโหลดหลายไฟล์พร้อมกันได้)
- ดาวน์โหลดไฟล์เทมเพลตเปล่า `ExportSO_Blank_Template.xlsx` ได้ทันที
- ตารางสั่งซื้อ Matrix: Compact Mode, ซ่อน/แสดงคอลัมน์ `Group`/`Promo/Note`, Sticky Columns, Active Row Focus Highlight, คัดลอกยอดวันก่อนหน้า, Undo/Redo (`Ctrl+Z`/`Ctrl+Y`), คีย์ลัด Excel Navigation
- ชุดสั่งซื้อ (Presets) และตัวคำนวณ Par Level Suggested Order
- Dashboard พร้อมกราฟ Recharts (แยกตาม Template, แยกตามวัน, Top 8 SKU) และปุ่ม Jump-to-Edit
- Dark / Light Mode และคีย์ลัด `/` (ค้นหา), `?` (เปิดหน้าต่างคีย์ลัด)
- ส่งออก Excel (`.xlsx`), รายการที่สั่ง (`.csv`), และสำรองข้อมูล (`.json`)

## คำสั่งใช้งาน
```bash
npm install
npm run dev      # เปิดโหมดพัฒนา
npm run build    # Build สำหรับ production (dist/)
npm run preview  # พรีวิว production build
```

## Deploy ขึ้น Vercel
โปรเจกต์มีไฟล์ `vercel.json` ตั้งค่าไว้พร้อมแล้ว สามารถ Push ขึ้น GitHub แล้วเชื่อมกับ Vercel หรือรัน `vercel --prod` ได้ทันที
