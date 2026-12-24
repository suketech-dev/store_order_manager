# Store Order Management System (ExportSO) — v6.3.0

Offline-first Progressive Web App (PWA) for retail stores to manage weekly **ExportSO (`.xlsx`)** order templates for **Microsoft Dynamics 365 Finance & Operations (D365FO)**.

## Core Guarantees
- **D365FO Strict Template Lock:** Only `Qty` cells (whole digits `0–9`) may be edited. Export patches `Qty` and `Total` while preserving original `.xlsx` XML, sheet layout, and original filenames.
- **English-Only Application UI:** All app chrome, navigation, modals, and status messages use English (`EN`). Imported file data (product descriptions, promotions, notes, store names) preserves original `TH/EN` content. Thai Kedmanee fallback tokens remain active in the command parser for keyboard layout resilience.
- **Dark-Only Obsidian Design System:** High-contrast monochrome terminal ergonomics using `IBM Plex Mono` + `IBM Plex Sans Thai`.

## 5-Step Linear Workflow
1. **Boot & Update Check (`BootSplashScreen.tsx`):** Hydrates IndexedDB drafts and checks `/version.json` + Service Worker updates before entry.
2. **Import File (`ImportStepScreen.tsx`):** Drag & drop or pick original D365FO `.xlsx` files (or continue with saved local templates).
3. **Select Mode (`ModeSelectScreen.tsx`):** Choose **Graphic Mode (`1`)** or **Cryptic Mode (`2`)**.
4. **Order (Dual Independent Modes):**
   - **Graphic Mode (GUI):** Point-and-click `Import › Order › Export` workflow (`Header`, `MatrixView`, `MatrixToolbar`, `MatrixCardGrid`, `ExportView`).
   - **Cryptic Mode (Command Page):** Clean borderless `#000000` terminal (`KB-100%`) with fixed columns (`44|88|340|46|140|48|62×7|72px`), `F1–F12` / `Tab` template switching, `gui` / `imp` / `exp` system commands, and `?` / `Esc` 2-column reference popup.
   - Switch anytime via **`⌘/Ctrl+K`**. Both modes share one Dexie IndexedDB store and sync live across tabs via `BroadcastChannel('store-order-sync-v1')`.
5. **Export File (1-Click ZIP):** Pre-Flight check followed by `exportAllAsZipForD365FO` — downloads a single `.zip` containing separate `.xlsx` files per template with original D365FO filenames.

## Tech Stack
- **Frontend:** Vite 5.4 · React 18.3 · TypeScript 5.6 · Tailwind CSS 3.4
- **Storage & Files:** Dexie.js (IndexedDB) · SheetJS (`xlsx`) · JSZip
- **PWA:** `vite-plugin-pwa` (offline-ready + update checks)
- **Icons:** `lucide-react`

## Commands
```bash
npm install
npm run dev      # Start local dev server
npm test         # Run unit tests (node --test tests/commandParser.test.mjs)
npm run build    # Type-check (tsc -b) + production bundle (vite build)
```
