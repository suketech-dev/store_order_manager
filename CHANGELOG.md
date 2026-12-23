# Changelog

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
