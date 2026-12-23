# Store Order Management System (ExportSO) v5.4.0

เว็บแอปพลิเคชันจัดการใบสั่งซื้อสาขารายสัปดาห์สำหรับไฟล์ **ExportSO** ของ **Microsoft Dynamics 365 Finance & Operations (D365FO)** พัฒนาด้วย **Vite + React 18 + TypeScript + Tailwind CSS** สถาปัตยกรรมแบบ **Clean Architecture** + **Offline-First PWA (`vite-plugin-pwa` + Dexie.js)** + **Keyboard-First & Cryptic Command Mode** และ Deploy บน Vercel

- **Live App:** https://storeordermanager.vercel.app/
- **Repository:** https://github.com/suketech-dev/store_order_manager

## ขั้นตอนการใช้งานประจำสัปดาห์ (D365FO Flow)

```text
Create SO (D365FO ทุกวันจันทร์) → Load file (.xlsx) → Order (เฉพาะ Qty 0–9) → Review & Export ZIP → Import file (D365FO)
```

> **กฎสำคัญ (D365FO Strict Template Lock)**
> ไฟล์ `.xlsx` ต้องนำเข้ากลับเข้าสู่ D365FO ซึ่งล็อกโครงสร้างและชื่อไฟล์ต้นฉบับไว้ ระบบจึงอนุญาตให้แก้ไขได้ **เฉพาะช่องจำนวนสั่งซื้อ (`Qty`, ตัวเลข `0–9` เท่านั้น)** และจะแพตช์เฉพาะเซลล์ `Qty` กับแถว/คอลัมน์ `Total` ตอนส่งออก โดยไม่แก้ `Code Sun`, `Store Name`, วันที่, `SO Number`, `Line no.`, `Code`, `Description`, `Groups`, `Promo`, `Note`, `Multiple Qty` หรือเพิ่ม/ลบแถว SKU

## ฟีเจอร์หลัก (v5.4.0)

### 1. โหมดคีย์บอร์ดเต็มรูปแบบ & Cryptic Command Palette (`src/domain/`, `CommandDialog.tsx`)
- **Keyboard-First Grid (`MatrixView.tsx`):** ใช้ `KeyboardEvent.code` ทำให้พิมพ์ตัวเลขและใช้คีย์ลัดได้ทันทีทั้งแป้น **ภาษาไทยและอังกฤษ** โดยไม่ต้องสลับภาษา พร้อม **Roving `tabindex`** และไฮไลต์แถวสินค้า + หัวคอลัมน์วันส่งที่กำลังโฟกัส
  - `/` ค้นหา SKU/ชื่อ แล้วกด `Enter` กระโดดเข้าช่องกรอกแรกทันที
  - `↑ ↓ ← →` เลื่อนช่องพร้อมคลุมค่าเดิม, `Enter` / `Shift+Enter` เลื่อนลง/ขึ้น
  - `+` / `-` เพิ่ม-ลดยอดทีละ `Multiple Qty` (ไม่ต่ำกว่า `0`)
  - `⌘/Ctrl+Enter` เติมค่าช่องปัจจุบันครบทุกวันในแถว
  - `Delete` / `Backspace` ล้างค่าเป็น `0` · `[` / `]` สลับ Template · `⌘/Ctrl+Z` / `⌘/Ctrl+Shift+Z` (Undo/Redo)
- **Cryptic Command Palette (`⌘/Ctrl+K`):** สั่งงานด่วนด้วยรูปแบบ `<สินค้า> <จำนวน> <วัน>` เช่น `22 20 all`, `24 10 2,4,6`, `24 12 1-5` หรือพิมพ์ `x` เพื่อเปิดหน้าตรวจสอบก่อนส่งออก ZIP (`⌘/Ctrl+E`) พร้อม Live Preview, เตือน `Multiple Qty`, ไม่เดาเองเมื่อเลขท้ายซ้ำ และย้อนกลับได้ใน 1 ขั้นตอน (`?cmd=0` เพื่อปิดผ่าน Feature Flag)

### 2. Offline-First Storage & PWA (`src/db/appDb.ts`, `vite-plugin-pwa`)
- **Dexie.js (`IndexedDB` · `exportso_d365_db_v5`):** เก็บ Draft ใบสั่งซื้อ, Snapshots, Presets, Par Level และไฟล์ `.xlsx` ต้นฉบับจาก D365FO ใน IndexedDB อัตโนมัติ พร้อม auto-migration จาก `localStorage` เดิม (ไม่กระทบงานที่ค้างไว้)
- **Workbox Service Worker (`vite-plugin-pwa`):** แคช App Shell สำหรับใช้งานออฟไลน์เต็มรูปแบบ และตั้งค่า `NetworkOnly` สำหรับ `/version.json` เพื่อให้ Soft Update Banner ตรวจเวอร์ชันใหม่ได้แม่นยำ
- **Live Online / Offline Auto-Save Badge (`Header.tsx`):** แสดงสถานะจริงมุมขวาบน (`ออนไลน์ · บันทึกแล้ว HH:MM` หรือ `ออฟไลน์ · บันทึกในเครื่องแล้ว`)

### 3. แดชบอร์ดวิเคราะห์ (`DashboardView` — Lazy-loaded)
- **Multi-Filter Bar:** กรองพร้อมกันได้ทั้ง `Template`, `กลุ่มสินค้า` และ `วันส่ง` พร้อมปุ่ม `ล้างตัวกรอง` และ `พิมพ์สรุป`
- **KPI Strip 4 การ์ด:** สถานะไฟล์ต้นฉบับ D365FO ใน IndexedDB, ความคืบหน้า SKU ที่สั่ง (`%`), ยอดสั่งรวม/เฉลี่ยต่อวัน และจำนวนรายการ Multiple ผิดเงื่อนไข
- **กราฟแนวโน้มรายวัน (Bar / Line)** และ **Doughnut (สัดส่วนตามกลุ่มสินค้า)** + **Top 8 SKU** + **Sortable & Paginated Table** (50 รายการ/หน้า)

### 4. นำเข้า / ส่งออก & Hard-Lock Validation (`ExportView`, `parsers/`, `validators/`)
- **One-Click ZIP Export (`jszip`):** ดาวน์โหลดทุก Template รวมใน `.zip` เดียว โดยคงชื่อไฟล์และโครงสร้าง `.xlsx` ต้นฉบับของ D365FO 100%
- **Excel Pre-Flight Validator + Hard Lock Export (`src/validators/preFlight.ts`):** ตรวจครบ 4 ด้านก่อนส่งออก และ **ล็อกปุ่มส่งออกอัตโนมัติ** หากพบข้อผิดพลาดระดับ `fail`
- **ตารางสถานะไฟล์ต้นฉบับ D365FO:** แสดงสถานะ `พร้อม` / `ไม่พบ` ใน IndexedDB ครบทุก Template ในหน้าเดียว

## โครงสร้างโปรเจกต์ (Clean Architecture)

```text
├── public/
│   ├── icon-192.svg
│   ├── icon-512.svg
│   └── manifest.webmanifest
├── src/
│   ├── application/
│   │   └── setQuantities.ts      # Unified Qty mutation use-case (1 action = 1 Undo step)
│   ├── domain/
│   │   ├── commandParser.ts      # Pure Cryptic parser (active template only, ambiguous chooser)
│   │   └── keyboard.ts           # Layout-independent KeyboardEvent.code helpers (TH/EN)
│   ├── db/
│   │   └── appDb.ts              # Dexie.js IndexedDB (workbooks, drafts, snapshots, presets, par)
│   ├── parsers/
│   │   ├── d365Parser.ts         # อ่านไฟล์ ExportSO (.xlsx / .xls / .json)
│   │   └── exportPatcher.ts      # แพตช์เฉพาะ Qty/Total คงต้นฉบับ D365FO + ZIP Export
│   ├── validators/
│   │   ├── cellRules.ts          # กฎตรวจค่า Qty (0–9) และข้อความ Inline Error
│   │   └── preFlight.ts          # Pre-Flight Validator 4 ด้าน + canExport (Hard Lock)
│   ├── components/
│   │   ├── CommandDialog.tsx     # Cryptic Command Palette (⌘/Ctrl+K)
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
│   │   ├── featureFlags.ts       # Feature flag (?cmd=0)
│   │   ├── orderMath.ts
│   │   └── storage.ts            # UI preferences เบาๆ (theme, compact, cols)
│   ├── App.tsx
│   ├── index.css
│   ├── main.tsx
│   └── vite-env.d.ts
├── tests/
│   └── commandParser.test.mjs    # Unit tests สำหรับ parser, keyboard และ setQuantities
├── CHANGELOG.md
├── package.json
├── vercel.json
└── vite.config.ts                # vite-plugin-pwa (Workbox) + manualChunks + version.json
```

## คำสั่งใช้งาน

```bash
npm install
npm run dev      # เปิดโหมดพัฒนา
npm test         # รัน Unit Tests (commandParser, keyboard, setQuantities)
npm run build    # ตรวจสอบ TypeScript + Build production (dist/, dist/sw.js, dist/version.json)
npm run preview  # พรีวิว production build
```

## การ Deploy บน Vercel & ความปลอดภัย

- **Client-side App ล้วน 100%:** ไม่มี Secret Key หรือ Credential ของระบบ ERP ฝั่ง Frontend ข้อมูลทั้งหมดเก็บอยู่ในเครื่องผู้ใช้ (`IndexedDB`)
- **Framework Preset:** `Vite` · **Build Command:** `npm run build` · **Output Directory:** `dist`
- **Headers (`vercel.json`):** ตั้งค่า `Cache-Control: no-store` สำหรับ `/version.json` และ `/sw.js`

ดูประวัติการเปลี่ยนแปลงทั้งหมดได้ที่ [`CHANGELOG.md`](./CHANGELOG.md)
