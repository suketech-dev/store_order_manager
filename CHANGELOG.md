# Changelog

## [5.9.4] - 2026-12-24
### Fixed
- **Restored `<tbody>` / `<tfoot>` JSX Structure in `MatrixView.tsx`**: Fixed the truncated JSX block introduced during the v5.9.3 footer highlight edit so `tsc -b && vite build` compiles cleanly with conditional Grand Total highlighting (`> 0`).

## [5.9.3] - 2026-12-24
### Polished (Visual Hierarchy Micro-Polish)
- **Subtle `Group` / `Promo/Note` Toggles (`MatrixToolbar.tsx`)**: Replaced solid white active fill with a refined dark bordered pill (`#1f1f1f` / `#3f3f46`) so the active Template tab remains the single clear focal point.
- **Conditional Grand Total Highlight (`MatrixView.tsx`)**: Footer Grand Total cell stays quiet (`#0a0a0a` / `#737373`) when `0` and lights up (`#10b981` in Graphic Mode, inverted white in Order Terminal Mode) only once units are ordered (`> 0`).

## [5.9.2] - 2026-12-24
### Changed (Dark-Only Obsidian PWA)
- **Removed Light Mode**: Locked the entire application permanently to Dark Mode (`<html class="dark">`, `color-scheme: dark`, zero light flash on boot) and removed the Sun/Moon toggle button from `Header.tsx`.
- **Matched PWA Titlebar to Obsidian (`#0a0a0a`)**: Updated `theme-color` in `index.html` and `public/manifest.webmanifest` from legacy teal (`#0f766e`) to `#0a0a0a` so installed desktop/macOS PWA windows blend seamlessly with the dark Geist UI.

## [5.9.1] - 2026-12-24
### Polished (Vercel Geist Semantic Color Accents in Graphic Mode)
- **Tasteful Semantic Accents on Dark/Light Geist Canvas**: Preserved the clean `#000000`/`#0a0a0a`/`#111111`/`#262626` layout in Normal (Graphic) Mode while adding purposeful semantic accents:
  - **Emerald**: Ordered Qty cells, row/footer totals, template unit badges, Online indicator, and primary Export CTA.
  - **Sky**: Active focus ring, active column header, `คัดลอก` links, and `คำสั่ง ⌘K` terminal trigger button.
  - **Amber**: `D365FO Lock` badge, `Multiple ผิด` filter/cell warnings, and `Promo` highlights.
  - **Rose**: Destructive `ล้างจำนวน` and row-clear (`×`) controls.
- **Order Terminal Mode (`⌘+K`)** remains 100% pure monochrome.

## [5.9.0] - 2026-12-24
### Changed (Unified Vercel Geist Monochrome Theme + Strict Terminal Controls)
- **Hidden Toasts in Order Terminal Mode**: Suppressed `<ToastContainer />` and cleared queued toasts while in Order Terminal Mode so zero popups distract keyboard ordering.
- **Disabled `Esc` for Mode Toggle**: `Escape` no longer closes Order Terminal Mode (it only clears the current prompt line or closes inline help); `⌘/Ctrl+K` is now the sole dedicated open/close toggle for Order Terminal Mode.
- **Unified Terminal Monochrome Palette in Normal Mode**: Harmonized `index.css`, `Header.tsx`, `MatrixToolbar.tsx`, `MatrixView.tsx`, and `MatrixCardGrid.tsx` to pure Vercel Geist Monochrome (`#000000`/`#0a0a0a`/`#111111`/`#262626`/`#ededed` in Dark Mode, crisp `#ffffff`/`#fafafa`/`#111111` in Light Mode) so Normal Mode and Order Terminal Mode share one seamless design language.

## [5.8.3] - 2026-12-24
### Changed (All Rows Visible + Removed PageUp/PageDown)
- **Show All Rows (No Pagination)**: Removed 100-row pagination slicing in `MatrixView.tsx` so every SKU in the active template renders in a single continuous scrollable table (works seamlessly with `↑`/`↓` arrow scrolling and `g <line>` jump).
- **Removed `PageUp` / `PageDown` Shortcuts**: Replaced `PgUp`/`PgDn` with direct `↑`/`↓` arrow scrolling and `Shift+↑`/`↓` for fast scrolling, and updated `CMD REF` accordingly.

## [5.8.2] - 2026-12-24
### Added & Improved (Order Terminal Keyboard Controls)
- **Arrow Keys Table Scrolling (`↑`/`↓`/`←`/`→`)**: Press `ArrowUp`/`ArrowDown` directly inside Order Terminal Mode to scroll the order table smoothly (with `Shift+↑/↓` or `PageUp`/`PageDown` for fast page scrolling, `ArrowLeft`/`ArrowRight` for horizontal scroll when the prompt is empty, and `Alt+↑/↓` for command history recall). Ambiguous SKU selection and Tab autocomplete lists continue to take priority when active.
- **Capture-Phase `⌘/Ctrl+K` Toggle**: Intercepts `⌘/Ctrl+K` (layout-independent TH/EN) at capture phase and inside the terminal prompt to reliably open and close Order Terminal Mode without browser shortcut interference.

## [5.8.1] - 2026-12-24
### Polished (Design Critique & WCAG 2.1 AA Craft Pass)
- **Fixed-Width SKU Rail (`w-[66px]`)**: Aligns all product descriptions into a straight vertical column and expands `Promo / Note` width (`140px–220px`) to prevent premature note truncation.
- **Pixel-Aligned Numeric Columns**: Matched right padding (`10px`) between `.qty-input` cells and footer day totals so every digit aligns cleanly from top to bottom.
- **Balanced 32px Row Rhythm & Ordered-Row Accent**: Upgraded Order Terminal row height to `32px` with a subtle 2px white left indicator on ordered rows (`total > 0`) for instant visual scanning.
- **WCAG 2.1 AA Typography & Prompt Refinement**: Raised muted labels (`SO Number #8a8a8a`, `Mult #a1a1a1`, `0 #525252`) and refined the bottom command prompt (`13px` crisp mono with concise placeholder).

## [5.8.0] - 2026-12-24
### Changed & Fixed (Ultra-Clean Tabular Order Terminal)
- **Zero-Overflow 7-Day Grid Fit**: Compacted column widths (`Line 38px`, `Day #1–#7 62px`, `Mult 38px`, `รวม 52px`) and slimmed `CMD REF` rail (`196px–210px`) so all 7 delivery days (`#1`–`#7`), `Promo / Note`, and `รวม` fit cleanly on screen with zero horizontal clipping.
- **True Tabular Grid (Zero Box Soup)**: Removed rounded input borders around `0` cells and replaced them with crisp hairline vertical & horizontal gridlines (`#1a1a1a`), subtle zebra row tint (`#050505`), flush borderless `0` cells (`#404040`), and high-contrast bold white ordered cells (`#ffffff` on `#141414`).
- **Clean Header Hierarchy**: Removed bluish pill borders from the `SO Number` header row and replaced dual day-header boxes with a clean 2-line tabular header (`#1 จ.` / `28/10`).
- **Minimal Geist Top Strip (`OrderTerminalBar`)**: Simplified top status bar to flat template tabs and crisp monochrome metadata.
- **WCAG 2.1 AA Footer Contrast Fix**: Fixed the Grand Total (`รวม`) footer cell override (`!bg-white !text-black`) so the total figure renders at 21:1 contrast.

## [5.7.1] - 2026-12-24
### Refactored (Component Modularity — 100% Visual & Behavioral Parity with v5.7.0)
- **Decomposed `src/components/MatrixView.tsx` (1,098 → 750 lines)** into 3 focused subcomponents under `src/components/matrix/`:
  - `OrderTerminalBar.tsx` (105 lines): Monochrome Vercel Geist Order Terminal top status bar (`KB-100%`, template badges, active filters, page/order counters).
  - `MatrixToolbar.tsx` (414 lines): Normal-mode Template selector card, search/filter bar, Undo/Redo, Auto-Round, Clear, and encapsulated `เครื่องมือ ▾` dropdown menu.
  - `MatrixCardGrid.tsx` (159 lines): Mobile/Card grid view with delivery-day tabs, `+/-` Multiple steppers, and quick-fill buttons.
- Zero visual, UX, keyboard shortcut, or D365FO Strict Template Lock changes.

## [5.7.0] - 2026-12-24
### Added & Changed
- **Weekday Badges on Date Column Headers (`getThaiWeekdayShort`)**: Automatically parses `DD/MM/YYYY`, Buddhist Era (`2567`), and ISO dates to display Thai weekday labels (`จ.`, `อ.`, `พ.`, `พฤ.`, `ศ.`, `ส.`, `อา.`) beside every date column in both Normal Mode and Order Terminal Mode (`#1 จ. 28/10`).
- **Promo / Note Column Visible in Cryptic Command Mode**: Keeps the `Promo / Note` column visible in compact single-line format during Order Terminal Mode so store promo/pack notes remain visible while ordering.
- **Vercel Geist Monochrome Design System**: Refined Order Terminal Mode to pure Vercel Geist dark tokens (`#000000` canvas, `#0A0A0A` surfaces, `#111111` elevated pills/inputs, `#262626` hairline borders, `#EDEDED`/`#A1A1A1` typography, and `rounded-md` subtle geometry).

## [5.6.0] - 2026-12-24
### Added & Changed
- **Pure Monochrome Amadeus Order Terminal (100% Keyboard-Only Mode)**:
  - **Full Monochrome Terminal Theme (`.amadeus-terminal`)**: Entering Cryptic Command Mode (`⌘/Ctrl+K` on the Order tab) transforms the entire workspace into a razor-sharp monochrome obsidian/white terminal with pure monospace typography, inverted active badges, bold white ordered cells, dashed `[!]` Multiple warnings, and white phosphor commit flash.
  - **100% Mouse Lock (`KB-100%`)**: Intercepts and blocks all mouse clicks, double-clicks, context menus, and scroll wheel events during Order Terminal Mode, hides the mouse cursor, keeps focus permanently welded to the command prompt, and flashes `[KEYBOARD ONLY · ESC EXIT]` if a mouse action is attempted.
  - **100% Keyboard Table Navigation**: Added `PageUp`/`PageDown` (and `Alt+↑/↓`) smooth table scrolling, `g <line>` (e.g., `g 45`) to jump/scroll directly to any Line number across pages, and `pn` / `pp` for keyboard pagination.

## [5.5.1] - 2026-12-24
### Fixed & Improved (Design & WCAG 2.1 AA Polish)
- **Day Index Badges (`#1`–`#7`) in Order Mode Header**: Displays `#1` through `#7` directly beside each delivery date so Cryptic day selectors (`1-5`, `1,3`) require zero mental counting.
- **WCAG 2.1 AA Contrast (≥ 4.5:1)**: Raised dark-mode contrast on `Line`, `SKU`, `Mult`, `0` totals, `.qty-input` placeholders (`#94a3b8`), and right-side Cheatsheet Rail helper text (`slate-300`).
- **Wider Product Descriptions**: Expanded Order Mode product column cap (`max-w-[380px]`) so long SKU suffixes (`_1 POUND`, `_BD`) stay readable without premature truncation.
- **Clean Focus Feedback**: Suppressed stale `activeCell` row/column highlights while in Command Mode so only live `cmdPreview` targets and commit flashes highlight.
- **Compact Header in Order Mode**: Auto-hid click-only `คัดลอก` links under date headers in Order Mode to gain extra vertical row space.

## [5.5.0] - 2026-12-24
### Added & Changed
- **Dedicated Order Mode (High-Density Workspace + Right Cheatsheet Rail)**:
  - **Locked strictly to Order page**: Cryptic Command Mode (`⌘/Ctrl+K`) is now exclusively bound to the Order (`matrix`) tab and closes automatically when switching away.
  - **Maximum Table Visibility**: Hides the top navigation Header and idle Command hint strip while in Order Mode, switches product rows to ultra-dense single-line layout (auto-hiding `Group`, `Promo/Note`, and `ด่วน` columns), showing nearly 2× more SKUs on screen simultaneously.
  - **Far-Right Cheatsheet Rail (`CommandCheatsheetRail.tsx`)**: Slim 210–228px docked cheatsheet panel on the far right with compact syntax reference and live recent command feed (toggleable via `?` or the `โพย` button).
  - **English Navigation Tabs (`Header.tsx`)**: Updated main navigation tabs to `Order`, `Dashboard`, and `Import / Export`.

## [5.4.0] - 2026-12-24
### Changed
- **Amadeus Focus Mode (De-cluttered Workspace)**:
  - **Auto-Focus Slim Bar**: Opening Command Mode (`⌘/Ctrl+K`) automatically collapses the top Template card and 12-button Toolbar into a single compact row with template pills, active filter chips, order totals, and a 1-click `แถบเครื่องมือ` override button (+~40% vertical table space).
  - **Auto-Hide Quick-Action Column**: Hides the redundant `ด่วน` (`ทุกวัน` / `×`) column while in Command Mode to give `Qty` inputs more horizontal breathing room.
  - **Smart Pagination**: Auto-hides the pagination footer whenever all items fit on 1 page (`totalPages <= 1`).
  - **Streamlined Normal Toolbar**: Consolidates secondary tools (`Presets`, `Par Level`, `Snapshots`, `ค้นหาข้ามทุก Template`, `การ์ด/ตาราง`, `Compact`) into a single `เครื่องมือ ▾` dropdown menu.
  - **Minimalist Terminal Hint**: Removes duplicate syntax copy from Command Bar status strip and placeholder (full cheatsheet remains 1 keystroke away via `?`).

## [5.3.0] - 2026-12-24
### Added
- **Amadeus Pro Command Mode (4 Major Upgrades)**:
  1. **Table Live Sync**: Auto-scroll, cross-page pagination jump, real-time cyan row/cell highlight while typing commands, and 900ms emerald commit flash on updated cells.
  2. **Smart Qty Syntax**: Multiple shorthand (`5 2m all`), relative +/- delta (`5 +10 1,3,5`, `5 -5 all` clamped at 0), row clear shorthand (`5 c` / `5 c 1-3`), and semicolon batch mode (`1 12 all; 2 2m 1-5; 5 c`) with single-step Undo.
  3. **System Commands**: Template switching (`t f3`, `tn`, `tp`), quick table search (`/milk`, `/`), filters (`f m`, `f o`, `f all`), quick actions (`u`, `r`, `round`), and toggleable `?` cheatsheet drawer.
  4. **Search-by-Name + Tab Autocomplete**: Live suggestions by Line, SKU, or product name with `↑/↓` navigation and `Tab` completion to `#Line`, while preserving free Thai typing after `/`.
- Expanded unit test suite to 13/13 passing tests covering all Amadeus Pro syntax, keyboard layout operators, and atomic patches.

## [5.2.1] - 2026-12-24
### Fixed (Cryptic Command Mode — Line Number Lookup)
- **รองรับการพิมพ์เลขแถว (`Line`) ใน Cryptic Mode (`src/domain/commandParser.ts`, `src/domain/keyboard.ts`, `src/components/CommandDialog.tsx`):**
  - แก้ปัญหาเมื่อพิมพ์เลขแถว เช่น `5 10 all` แล้วระบบแจ้ง `ไม่พบรหัสสินค้า "5"` โดยเพิ่มการค้นหาจากคอลัมน์ `Line` (`it.l`) ควบคู่กับรหัสสินค้า/เลขท้ายรหัส
  - รองรับการระบุแถวแบบเจาะจงด้วย `#` เช่น `#2 5 all` (รองรับทั้งแป้นไทย/อังกฤษผ่าน `Shift+Digit3`) เพื่อข้ามกรณีเลขแถวชนกับเลขท้ายรหัสสินค้าอื่น
  - หากเลขที่พิมพ์ตรงกับทั้งเลขแถวและเลขท้ายรหัสของสินค้าคนละตัว ระบบจะแสดงรายการให้เลือกพร้อมป้าย `L<n>` (ไม่เดาเอง)

## [5.2.0] - 2026-12-24
### Changed & Added (Amadeus-Style Bottom Cryptic Command Bar)
- **แถบคำสั่งด่วนด้านล่างจอ (`src/components/CommandDialog.tsx`, `src/App.tsx`):** เปลี่ยนจาก Popup กลางจอที่มีฉากหลังมืดบังตาราง เป็น **Bottom-Docked Command Bar** ติดขอบล่างจอ (จัดวางใน flex column ใต้ `<main>` ทำให้พื้นที่ตารางสินค้าปรับความสูงอัตโนมัติ มองเห็นรายการสินค้า รหัส Mult และยอดรวมท้ายตารางครบ 100% ขณะพิมพ์คำสั่ง)
- **โหมดคีย์ต่อเนื่องแบบ Amadeus (Rapid-Fire Entry):** กด `Enter` เพื่อบันทึกคำสั่งแล้วช่องคำสั่งจะล้างค่าและโฟกัสค้างไว้ให้พิมพ์ SKU ถัดไปได้ทันทีโดยไม่ต้องกด `⌘/Ctrl+K` ซ้ำ พร้อมแสดงป้าย `บันทึกแล้ว` ของคำสั่งล่าสุด และกด `Esc` เพื่อปิดและคืนโฟกัสกลับช่องเดิม
- **ประวัติคำสั่งในเซสชัน (`↑` / `↓`):** กดลูกศรขึ้น-ลงในช่องคำสั่งเพื่อเรียกคำสั่งที่เพิ่งพิมพ์กลับมาแก้ไขซ้ำได้สูงสุด 25 คำสั่ง
- **ปุ่ม Toggle สถานะเปิด/ปิด (`MatrixView.tsx`):** ปุ่ม `คำสั่ง ⌘K` บนแถบเครื่องมือสลับเปิด/ปิดและไฮไลต์สีเขียวเข้มเมื่อแถบคำสั่งเปิดอยู่

## [5.1.2] - 2026-12-24
### Fixed (Layout & Responsive)
- **รองรับ `100dvh` และโหมดพิมพ์ (`App.tsx`, `Header.tsx`):** เปลี่ยนคอนเทนเนอร์หลักจาก `h-screen overflow-hidden` เป็น `h-[100dvh] print:h-auto print:overflow-visible` และเพิ่ม `print:static` ให้ Header แก้ปัญหาแถบ Pagination ถูกบังบน Safari มือถือ/iPad และแก้ปัญหาหน้าพิมพ์ Dashboard ถูกตัดเหลือ 1 หน้าจอ
- **แก้คอลัมน์ Sticky ด้านขวา (`รวม`) ทับปุ่ม `ด่วน` (`MatrixView.tsx`):** ย้ายคอลัมน์ `ด่วน` มาไว้ก่อนคอลัมน์ `รวม` ทั้ง `thead`, `tbody`, `tfoot` เพื่อให้ `รวม` (`right: 0`) เป็นคอลัมน์ขวาสุดจริงไม่ทับปุ่มตอนเลื่อนแนวนอน
- **พื้นหลังทึบให้เซลล์ Sticky ทุกสถานะ (`MatrixView.tsx`, `index.css`):** กำหนดสีพื้นหลังทึบให้ `.sticky-col-1`, `.sticky-col-2`, `.sticky-col-right` ทั้งแถวปกติ, แถวโฟกัส และแถวเตือน Multiple (ทั้ง Light/Dark Mode) กันตัวเลขซ้อนทะลุตอนเลื่อนตาราง
- **Toolbar หน้าตารางไม่อึดอัดบนโน้ตบุ๊ก 1280–1440px (`MatrixView.tsx`):** เปลี่ยน breakpoint แถวเดียวจาก `xl:flex-nowrap` เป็น `2xl:flex-nowrap` เพื่อไม่ให้ปุ่มด้านขวาล้นขอบจอ

## [5.1.1] - 2026-12-24
### Fixed & Improved (Cryptic Command Mode)
- **รองรับแป้นภาษาไทยเต็มรูปแบบใน Cryptic Mode (`src/domain/keyboard.ts`, `src/components/CommandDialog.tsx`, `src/domain/commandParser.ts`):** เพิ่ม `codeToCrypticChar` แปลงปุ่มตัวเลข `0–9`, ตัวอักษร `a–z`, ลูกน้ำ `,` และขีด `-` เป็น ASCII อัตโนมัติขณะพิมพ์โดยไม่ต้องสลับภาษา พร้อม fallback สำหรับอักษรแป้นไทย (`ป` → `x`, `ฟสส` → `all`, `ม` → `,`, `ข` → `-`) กรณีวางข้อความหรือพิมพ์จากมือถือ
- **รองรับเว้นวรรคหลังลูกน้ำและขีด (`parseCommand` / `parseDaySelector`):** พิมพ์ `24 10 2, 4, 6` หรือ `24 12 1 - 5` ได้โดยไม่ติด error รูปแบบคำสั่ง (แต่ยังบล็อก token เกิน เช่น `22 20 all extra`)
- **Scroll รายการซ้ำ & กัน Modal ซ้อน (`CommandDialog.tsx`, `App.tsx`):** เพิ่ม `scrollIntoView({ block: 'nearest' })` เมื่อกด `↑/↓` เลือกรายการที่เลขท้ายซ้ำ และปิด modal อื่นอัตโนมัติเมื่อกด `⌘/Ctrl+K` หรือ `⌘/Ctrl+E` เพื่อกันหน้าต่างซ้อนทับ

## [5.1.0] - 2026-12-24
### Added
- **Keyboard-First Grid (`src/components/MatrixView.tsx`, `src/domain/keyboard.ts`):**
  - รองรับการใช้งานคีย์บอร์ดเต็มรูปแบบทั้งแป้นภาษาไทยและอังกฤษด้วย `KeyboardEvent.code` (พิมพ์ตัวเลขแถวบน/Numpad ได้ทันทีโดยไม่ต้องสลับภาษา และข้ามเหตุการณ์ระหว่าง `isComposing`)
  - เพิ่ม **Roving `tabindex`** (`tabIndex={0}` เฉพาะช่องที่กำลังทำงาน), ไฮไลต์แถวสินค้าและหัวคอลัมน์วันส่งที่กำลังโฟกัส
  - คีย์ลัดในตาราง: `↑ ↓ ← →` เลื่อนช่องพร้อมคลุมค่าเดิม, `Enter` / `Shift+Enter` เลื่อนลง/ขึ้น, `+` / `-` เพิ่ม-ลดทีละ `Multiple Qty` (ไม่ต่ำกว่า 0), `⌘/Ctrl+Enter` เติมค่าช่องปัจจุบันครบทุกวันในแถว, `Delete` / `Backspace` ล้างค่าเป็น 0, และกด `/` ค้นหาแล้วกด `Enter` กระโดดเข้าช่องแรกทันที
- **Cryptic Command Palette (`src/components/CommandDialog.tsx`, `src/domain/commandParser.ts`, `src/utils/featureFlags.ts`):**
  - เปิดได้ด้วย `⌘/Ctrl+K` หรือปุ่ม `คำสั่ง` บนแถบเครื่องมือ (ควบคุมผ่าน Feature Flag `isCommandPaletteEnabled` — ปิดได้ด้วย `?cmd=0`)
  - พิมพ์คำสั่งสั้นรูปแบบ `<สินค้า> <จำนวน> <วัน>` เช่น `22 20 all`, `24 10 2,4,6`, `24 12 1-5` หรือพิมพ์ `x` เพื่อเปิดหน้าตรวจสอบก่อนส่งออก ZIP
  - แสดง Live Preview ยอดรวมแถวใหม่และคำเตือน `Multiple Qty` ก่อนกดยืนยัน, ค้นเฉพาะ Template ปัจจุบัน, ไม่เดาเองเมื่อเลขท้ายซ้ำ (แสดงรายการให้เลือกด้วย `↑/↓` + `Enter`) และคืนโฟกัสกลับจุดเดิมเมื่อปิด
- **Unified Qty Mutation & Global Shortcuts (`src/application/setQuantities.ts`, `src/App.tsx`, `src/components/Modals.tsx`):**
  - รวมการแก้ไข `Qty` ทุกช่องทางผ่าน `setQuantities` (`applyQuantityPatches`) ทำให้ 1 คำสั่ง/การกระทำ = 1 Undo step และยังคงกฎ **D365FO Strict Template Lock** 100%
  - เพิ่มคีย์ลัดระบบผ่าน `event.code`: `⌘/Ctrl+K` (Cryptic), `⌘/Ctrl+E` (ตรวจ & ส่งออก ZIP), `[` / `]` (สลับ Template ก่อนหน้า/ถัดไป), `⌘/Ctrl+Z` / `⌘/Ctrl+Shift+Z` (Undo/Redo) และอัปเดตหน้าต่างคีย์ลัด `?` (`ShortcutsModal`) แยกหมวดพร้อมตัวอย่างคำสั่ง
- **Unit Tests (`tests/commandParser.test.mjs`):** เพิ่มชุดทดสอบ `parseCommand`, `parseDaySelector`, `codeToDigit` และ `applyQuantityPatches` รันได้ทันทีด้วย `npm test`

## [5.0.0] - 2026-12-24
### Added & Refactored
- **Dexie.js IndexedDB Architecture (`src/db/appDb.ts`):** ย้าย Draft ใบสั่งซื้อ, Snapshots, Presets, Par Level และไฟล์ `.xlsx` ต้นฉบับจาก D365FO เข้า IndexedDB (`exportso_d365_db_v5`) พร้อม migration อัตโนมัติจาก `localStorage` เดิม (ไม่กระทบข้อมูลค้าง)
- **Clean Architecture Separation:** แยกโค้ดออกจาก `components/` และ `utils/` เป็น `src/parsers/` (`d365Parser.ts`, `exportPatcher.ts`) และ `src/validators/` (`cellRules.ts`, `preFlight.ts`) โดยคงกฎ **D365FO Strict Template Lock** แก้ได้เฉพาะ `Qty` และส่งออก `.xlsx` ตามชื่อไฟล์ต้นฉบับ
- **PWA Offline ด้วย `vite-plugin-pwa` (Workbox):** แทนที่ `public/sw.js` แบบเขียนมือด้วย Workbox อัตโนมัติ (ตั้งค่า `NetworkOnly` สำหรับ `/version.json`) และแยก chunk `vendor-db` สำหรับ `dexie`
- **Hard Lock Export & UX Copy:** ล็อกปุ่มยืนยันส่งออกใน `ExportSummaryModal` เมื่อพบข้อผิดพลาดระดับ `fail` พร้อมแสดงจำนวนจุดที่ต้องแก้, เพิ่ม **Live Online / Offline + Auto-save timestamp badge** ใน `Header.tsx`, ปรับ Empty State และ Action-labeled Confirm Dialog (`ล้างยอดเป็น 0` / `เก็บยอดเดิมไว้`)

## [4.2.1] - 2026-12-24
### Fixed
- ปรับสีแถบสรุปท้ายตาราง (`<tfoot>` "รวมตามตัวกรอง") ใน `src/components/MatrixView.tsx` จากสีดำตัดเหลือง (`bg-zinc-900` / `text-amber-300`) เป็นโทน teal อ่อนที่เข้ากับธีมแอปทั้งโหมดสว่าง (`bg-teal-50` / `border-teal-200`) และโหมดมืด (`dark:bg-[#13202a]` / `dark:border-teal-800`) พร้อมพื้นหลังทึบทุกเซลล์ป้องกันตัวเลขซ้อนตอนเลื่อนตาราง

## [4.2.0] - 2026-12-24
### Added & Improved
- **Dashboard Upgrade (`src/components/DashboardView.tsx` — build-dashboard):**
  - เพิ่ม **Multi-Filter Bar** กรองพร้อมกันได้ 3 มิติ (`Template`, `กลุ่มสินค้า`, `วันส่ง`) พร้อมปุ่มล้างตัวกรองและปุ่ม **พิมพ์สรุป (`window.print()`)** ที่ซ่อนปุ่มควบคุมอัตโนมัติ
  - เพิ่มปุ่มสลับกราฟยอดสั่งรายวันระหว่าง **Bar / Line** (เรียงวันที่ถูกต้อง + Dark Tooltip)
  - เพิ่มกราฟ **Doughnut (สัดส่วนตามกลุ่มสินค้า)** แบบ Top 5 + `อื่นๆ` พร้อมแสดง `%` ใน Legend และ Tooltip (ใช้ `recharts` เดิมจึงทำงานแบบ PWA Offline ได้ 100%)
  - อัปเกรดตารางรายการสั่งซื้อเป็น **Sortable Table** (คลิกหัวคอลัมน์เรียงได้ทุกคอลัมน์) พร้อม **Pagination (50 รายการ/หน้า)** เพื่อความลื่นไหลเมื่อ SKU เยอะ

## [4.1.0] - 2026-12-24
### Changed
- **Redesign `DashboardView` (`src/components/DashboardView.tsx`):**
  - เพิ่มตัวกรองมุมมองตาม Template (`ทั้งหมด` / แยกทีละ Template) และ Empty State กรณียังไม่โหลดไฟล์
  - ปรับ KPI Strip 4 การ์ดพร้อมไอคอนและแถบความคืบหน้า: ต้นฉบับ D365FO ใน IndexedDB, ความคืบหน้า SKU ที่สั่ง (%), ยอดสั่งรวม+เฉลี่ยต่อวัน, และตัวนับ Multiple ผิดเงื่อนไข (กดกรองดูรายการที่เตือนได้ทันที)
  - แก้กราฟยอดสั่งรายวันให้เรียงวันที่ `dd/mm/yyyy` ถูกต้อง และปรับ Tooltip ให้อ่านชัดทั้งโหมดสว่างและมืด
  - เปลี่ยนกราฟ Template เป็นรายการการ์ดสัดส่วนแบบคลิกข้ามไปแก้ไขได้ พร้อมแสดงสถานะไฟล์ต้นฉบับและป้ายเตือน
  - ปรับ Top 8 SKU เป็นแถบสัดส่วน และเพิ่มช่องค้นหา + ปุ่มกรอง `เฉพาะที่เตือน` ในตารางรายการที่สั่งซื้อ

## [4.0.1] - 2026-12-24
### Removed & Refactored
- ลบ `AddSkuModal` (dead code ~90 บรรทัด) และไอคอน `Plus` ที่ไม่ได้ใช้งานออกจาก `src/components/Modals.tsx`
- ลบ `downloadBlankTemplateXlsx()` และปุ่มโหลดเทมเพลตเปล่าจำลองออกจาก `src/utils/excel.ts` และ `src/components/EmptyState.tsx` เพื่อกันไฟล์จำลองหลุดเข้า D365FO
- ลบ `hasOriginalWorkbook()` ที่ถูกแทนที่ด้วย `getOriginalWorkbookEntry()` ใน `src/utils/excel.ts`
- ยุบแท็บ **"ตั้งค่าสาขา"** (`SettingsView.tsx`) ซึ่งอ่านอย่างเดียวทั้งหมด แล้วนำตารางสถานะไฟล์ต้นฉบับ D365FO (พร้อม/ไม่พบใน IndexedDB) ไปรวมไว้ในแท็บ **"นำเข้า / ส่งออก"** (`ExportView.tsx`) ทำให้เมนูเหลือ 3 ขั้นตอนตรงตาม flow วันจันทร์ (`ตารางสั่งซื้อ` → `แดชบอร์ด` → `นำเข้า / ส่งออก`)

## [4.0.0] - 2026-12-24
### Added
- **One-Click ZIP Export สำหรับ D365FO (`src/utils/excel.ts`, `jszip`):** เพิ่มปุ่ม **"ดาวน์โหลดรวมเป็น ZIP (1 คลิกสำหรับ D365FO)"** ในแท็บนำเข้า/ส่งออก แพ็กทุก Template แยกเป็นไฟล์ `.xlsx` ตามชื่อต้นฉบับพร้อมคงโครงสร้าง XML ของ D365FO (แยก `vendor-zip` chunk ใน `vite.config.ts`)
- **Excel Pre-Flight Validator (`src/utils/validator.ts`, `src/components/Modals.tsx`):** ตรวจสอบก่อนส่งออกอัตโนมัติใน `ExportSummaryModal` ครบ 4 ด้าน — (1) ไฟล์ต้นฉบับใน IndexedDB, (2) โครงสร้าง SO / Line / SKU ตรงต้นฉบับ 100%, (3) ค่า Qty เป็นจำนวนเต็ม 0–9 ไม่มีค่าติดลบ/ทศนิยม/NaN, และ (4) ความลงตัวของ Multiple Qty พร้อมแสดงตัวอย่างรายการที่ต้องระวัง
- **PWA Offline Support (`public/manifest.webmanifest`, `public/sw.js`, `src/main.tsx`, `src/components/UpdateBanner.tsx`):** รองรับการติดตั้งเป็นแอป (Standalone) และเปิดใช้งานแบบออฟไลน์ได้ด้วย Service Worker โดยไม่แคช `/version.json` และ `/sw.js` เพื่อให้ Soft Update Banner แจ้งเตือนเวอร์ชันใหม่ได้แม่นยำ พร้อมป้ายสถานะโหมดออฟไลน์

## [3.4.0] - 2026-12-24
### Added
- **IndexedDB Workbook Persistence (`src/utils/workbookDb.ts`):** บันทึกไฟล์ `.xlsx` ต้นฉบับจาก D365FO ลง `IndexedDB` อัตโนมัติ และกู้คืนกลับเข้าแคชเมื่อเปิดเว็บใหม่ ทำให้ปิดแท็บหรือรีเฟรชระหว่างวันจันทร์ได้โดยยังส่งออกด้วยไฟล์ต้นฉบับ 100%
- **Export Separate Files for D365FO (`exportSeparateTemplatesXlsx`):** ปุ่ม **"ส่งออกแยกทุกไฟล์ตามชื่อต้นฉบับ (สำหรับ D365FO)"** ในแท็บนำเข้า/ส่งออก เพื่อดาวน์โหลดครบทุก Template แยกไฟล์ตามชื่อเดิมพร้อมนำเข้ากลับ D365FO ทันที

## [3.3.0] - 2026-12-24
### Added
- **D365FO Strict Template Lock Mode:**
  - แคชไฟล์ `.xlsx` ต้นฉบับในหน่วยความจำ (`originalWorkbookCache`) และตอนส่งออกจะแก้ไข **เฉพาะเซลล์ `Qty` และแถว/คอลัมน์ `Total`** เท่านั้น โดยคง Header, โครงสร้าง, สไตล์ และข้อมูลอ้างอิง D365FO ต้นฉบับไว้ครบถ้วน
  - แสดงป้ายแจ้งเตือน `D365FO Lock · แก้ได้เฉพาะ Qty` บนตาราง และเตือนอัตโนมัติหากส่งออกในเซสชันที่ไม่ได้อัปโหลดไฟล์ต้นฉบับใหม่

### Removed
- ลบปุ่ม **เพิ่มรายการ SKU** (`AddSkuModal`) ออกจากหน้าตารางสั่งซื้อ เพื่อป้องกันจำนวนแถวไม่ตรงกับ Template ของ D365FO
- ล็อกหน้า **ตั้งค่าสาขา** (`SettingsView`) เป็นอ่านอย่างเดียว (เอาการแก้ `Code Sun`, `Store Name` และการเลื่อนวันที่ออกทั้งหมด)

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
