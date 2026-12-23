# Changelog

## [3.2.1] - 2026-12-24
### Changed
- ล็อกคอลัมน์ `Promo / Note` เป็นแบบอ่านอย่างเดียว ให้แก้ไขได้เฉพาะช่องกรอกจำนวนสั่งซื้อ (`Qty`) เท่านั้น
- เปลี่ยนช่อง `Qty` (ทั้งตารางและการ์ดมือถือ) เป็น `type="text" inputMode="numeric" pattern="[0-9]*"` พร้อมกรองเฉพาะตัวเลข `0–9` (บล็อกตัวอักษร, `e`, `+`, `-`, `.`, และค่าที่วางจากคลิปบอร์ดที่ไม่ใช่ตัวเลข) และกัน scroll เมาส์เปลี่ยนยอดโดยไม่ตั้งใจ

## [3.2.0] - 2026-12-24
### Added
- **Soft Update Banner** (`src/components/UpdateBanner.tsx`): ตรวจสอบ `/version.json` อัตโนมัติตอนเปิดเว็บ, ทุก 10 นาที และเมื่อกลับเข้าแท็บ (`visibilitychange`) เพื่อแจ้งเตือนให้รีเฟรชเมื่อมีเวอร์ชันใหม่โดยไม่บล็อกการทำงาน
- **Auto `version.json` Generator** (`vite.config.ts` & `src/vite-env.d.ts`): สร้าง `dist/version.json` และฝัง `__APP_VERSION__` จาก `package.json` อัตโนมัติทุกครั้งที่ build (พร้อมตั้งค่า `Cache-Control: no-store` ใน `vercel.json`)

## [3.1.1] - 2026-12-24
### Fixed
- ย่อ placeholder ช่องค้นหาใน `MatrixView` เป็น `"ค้นหา SKU / ชื่อ..."` เพื่อไม่ให้โดนตัดท้าย
- เพิ่มข้อความ `"ยังไม่มีข้อมูลยอดสั่งรายวัน"` ในกราฟรายวันหน้า `DashboardView` เมื่อยอดสั่งรวมยังเป็น `0`
- เรียงลำดับตาราง Template ในหน้า `SettingsView` ด้วย `sortTemplates()` ให้ตรงกับ Template Pills ด้านบน

## [3.1.0] - 2026-12-24
### Added
- **Mobile Quick-Order Card View** (`src/components/MatrixView.tsx`): สลับมุมมอง `การ์ด / ตาราง` สำหรับมือถือ พร้อมเลือกวันส่งและปุ่ม `+/-` ปรับยอดทีละ `Multiple Qty`
- **Export Summary / Verification Modal** (`src/components/Modals.tsx`): สรุปจำนวน Template, SKU ที่สั่ง, ยอดรวม และเตือนรายการที่ Multiple Qty ไม่ลงตัวก่อนดาวน์โหลด Excel
- **Order Draft History (Snapshots)** (`src/components/Modals.tsx`, `src/utils/storage.ts`): บันทึกและกู้คืนจุดบันทึกร่างได้สูงสุด 5 รายการ

## [3.0.0] - 2026-12-24
### Added
- อัปเกรดเป็น Vite + React 18 + TypeScript + Tailwind CSS (Empty State ก่อนอัปโหลดไฟล์)
- Code splitting (`manualChunks` + `React.lazy`), Par Level `แสดงทั้งหมด` toggle และ `.gitignore` `*.tsbuildinfo`
- ล็อกช่อง `SO Number` เป็นอ่านอย่างเดียว และปรับความหนาแน่นตารางเพิ่มพื้นที่ทำงาน
