# Store Order Management System (ExportSO) v4.2.1

เว็บแอปพลิเคชันจัดการใบสั่งซื้อสาขารายสัปดาห์สำหรับไฟล์ **ExportSO** ของ **Microsoft Dynamics 365 Finance & Operations (D365FO)** พัฒนาด้วย **Vite + React 18 + TypeScript + Tailwind CSS** รองรับการใช้งานแบบ **PWA Offline** และ Deploy บน Vercel

- **Live App:** https://storeordermanager.vercel.app/
- **Repository:** https://github.com/suketech-dev/store_order_manager

## ขั้นตอนการใช้งานประจำสัปดาห์ (D365FO Flow)

```
Create SO (D365FO ทุกวันจันทร์) → Load file (.xlsx) → Order (เฉพาะ Qty 0–9) → Export ZIP → Import file (D365FO)
```

> **กฎสำคัญ (D365FO Strict Template Lock)**
> ไฟล์ `.xlsx` ต้องนำเข้ากลับเข้าสู่ D365FO ซึ่งล็อกโครงสร้างเทมเพลตไว้ ระบบจึงอนุญาตให้แก้ไขได้ **เฉพาะช่องจำนวนสั่งซื้อ (`Qty`, ตัวเลข `0–9` เท่านั้น)** และจะแพตช์เฉพาะเซลล์ `Qty` กับแถว/คอลัมน์ `Total` ตอนส่งออก โดยไม่แก้ `Code Sun`, `Store Name`, วันที่, `SO Number`, `Line no.`, `Code`, `Description`, `Groups`, `Promo`, `Note`, `Multiple Qty` หรือเพิ่ม/ลบแถว SKU

## ฟีเจอร์หลัก (v4.2.1)

### 1. ตารางสั่งซื้อ (`MatrixView`)
- หน้าแรกแบบ **Empty State** รองรับ Drag & Drop นำเข้าไฟล์ `.xlsx`, `.xls` และ `.json` หลายไฟล์พร้อมกัน
- บังคับกรอกเฉพาะตัวเลข `0–9` (`inputMode="numeric"`) พร้อมกันลูกกลิ้งเมาส์เปลี่ยนยอดโดยไม่ตั้งใจ
- รองรับ **Mobile Quick-Order Card View** (สลับ `การ์ด / ตาราง` พร้อมปุ่ม `+/-` ปรับยอดตาม `Multiple Qty`)
- คีย์ลัดสไตล์ Excel (`↑ ↓ ← →`, `Enter`), `/` ค้นหา, `?` ดูคีย์ลัด, `Ctrl+Z` / `Ctrl+Y` (Undo/Redo)
- คัดลอกยอดวันก่อนหน้า, ปัดยอดขึ้นตาม `Multiple`, ชุดสั่งซื้อ (**Presets**), คำนวณยอดแนะนำจาก **Par Level** และประวัติร่าง (**Snapshot History** สูงสุด 5 รายการ)
- แถบสรุปยอดท้ายตาราง (`<tfoot>`) โทนสี teal เข้ากับทั้ง **Light / Dark Mode**

### 2. แดชบอร์ดวิเคราะห์ (`DashboardView` — Lazy-loaded)
- **Multi-Filter Bar:** กรองพร้อมกันได้ทั้ง `Template`, `กลุ่มสินค้า` และ `วันส่ง` พร้อมปุ่ม `ล้างตัวกรอง` และ `พิมพ์สรุป`
- **KPI Strip 4 การ์ด:** สถานะไฟล์ต้นฉบับ D365FO ใน IndexedDB, ความคืบหน้า SKU ที่สั่ง (`%`), ยอดสั่งรวม/เฉลี่ยต่อวัน และจำนวนรายการ Multiple ผิดเงื่อนไข
- **กราฟแนวโน้มรายวัน:** สลับดูได้ทั้ง **Bar Chart** และ **Line Chart** เรียงวันที่ `dd/mm/yyyy` ถูกต้อง พร้อม Dark Tooltip
- **กราฟ Doughnut:** แสดงสัดส่วนยอดสั่งตามกลุ่มสินค้า (Top 5 + `อื่นๆ`)
- **สถานะแต่ละ Template & Top 8 SKU:** กดข้ามไปแก้ไขแต่ละ Template ได้โดยตรง
- **Sortable & Paginated Table:** คลิกหัวตารางเรียงลำดับได้ทุกคอลัมน์ แบ่งหน้าละ 50 รายการ พร้อมช่องค้นหาและตัวกรอง `เฉพาะที่เตือน`

### 3. นำเข้า / ส่งออก & ความปลอดภัยข้อมูล (`ExportView`, `validator.ts`, `workbookDb.ts`)
- **IndexedDB Persistence:** เก็บไฟล์ `.xlsx` ต้นฉบับจาก D365FO ไว้ในเบราว์เซอร์อัตโนมัติ (รีเฟรชหรือปิดแท็บได้ไม่หาย)
- **One-Click ZIP Export (`jszip`):** ดาวน์โหลดทุก Template รวมใน `.zip` เดียว โดยคงชื่อไฟล์และโครงสร้างต้นฉบับ D365FO 100%
- **Excel Pre-Flight Validator:** ตรวจสอบก่อนส่งออกครบ 4 ด้าน — (1) ไฟล์ต้นฉบับใน IndexedDB, (2) โครงสร้าง SO / Line / SKU ตรงต้นฉบับ, (3) ค่า `Qty` เป็นจำนวนเต็ม `0–9`, และ (4) ความลงตัวของ `Multiple Qty`
- **ตารางสถานะไฟล์ต้นฉบับ D365FO:** รวมไว้ในหน้าเดียว (ยุบแท็บตั้งค่าสาขาที่อ่านอย่างเดียวออกไปแล้ว)
- รองรับส่งออกแยกทุกไฟล์ (`.xlsx`), รวมทุก Template ในไฟล์เดียว (`.xlsx`), `.csv` และ `.json`

### 4. PWA Offline & Soft Update Banner
- **Service Worker (`public/sw.js`) & Manifest:** ติดตั้งเป็นแอปได้ (Standalone) และเปิดใช้งานแบบออฟไลน์ได้
- **Soft Update Banner (`UpdateBanner.tsx`):** ตรวจ `/version.json` อัตโนมัติ (ไม่แคช) ตอนเปิดเว็บ, ทุก 10 นาที และเมื่อกลับเข้าแท็บ พร้อมป้ายแจ้งเตือนเมื่อใช้งานในโหมดออฟไลน์

## โครงสร้างโปรเจกต์

```text
├── public/
│   ├── icon-192.svg
│   ├── icon-512.svg
│   ├── manifest.webmanifest
│   └── sw.js
├── src/
│   ├── components/
│   │   ├── DashboardView.tsx
│   │   ├── EmptyState.tsx
│   │   ├── ExportView.tsx
│   │   ├── Header.tsx
│   │   ├── MatrixView.tsx
│   │   ├── Modals.tsx
│   │   ├── Toast.tsx
│   │   └── UpdateBanner.tsx
│   ├── types/order.ts
│   ├── utils/
│   │   ├── excel.ts
│   │   ├── orderMath.ts
│   │   ├── storage.ts
│   │   ├── validator.ts
│   │   └── workbookDb.ts
│   ├── App.tsx
│   ├── index.css
│   ├── main.tsx
│   └── vite-env.d.ts
├── CHANGELOG.md
├── package.json
├── vercel.json
└── vite.config.ts
```

## คำสั่งใช้งาน

```bash
npm install
npm run dev      # เปิดโหมดพัฒนา
npm run build    # ตรวจสอบ TypeScript + Build production (dist/ และ dist/version.json)
npm run preview  # พรีวิว production build
```

## การ Deploy บน Vercel

- **Framework Preset:** `Vite`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Headers:** กำหนด `Cache-Control: no-store` ให้ `/version.json` และ `/sw.js` ใน `vercel.json` เรียบร้อยแล้ว

ดูประวัติการเปลี่ยนแปลงทั้งหมดได้ที่ [`CHANGELOG.md`](./CHANGELOG.md)
