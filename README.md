# OrderDesk — v7.15.0

Offline-first Progressive Web App (PWA) for retail stores to manage weekly `.xlsx` order templates for **Microsoft Dynamics 365 Finance & Operations (D365FO)**.

**Live:** [storeordermanager.vercel.app](https://storeordermanager.vercel.app/)

## Core Guarantees
- **D365FO Strict Template Lock:** Only `Qty` cells (whole digits `0–9`) may be edited. Export patches only `Qty` and `Total` while preserving original `.xlsx` XML, sheet layout, and original filenames via `getOriginalWorkbookEntry`.
- **Single Source of Truth:** GUI and CMD modes share one Dexie IndexedDB store (`src/db/appDb.ts`), `src/core/useOrderStore.ts`, `src/application/setQuantities.ts`, and `src/parsers/*`, syncing live across tabs via `BroadcastChannel('store-order-sync-v1')`.
- **English-Only Application UI:** All app chrome, navigation, modals, and status messages use English (`EN`), while the CMD reference rail (`คู่มือคำสั่ง`) and imported file data preserve `TH/EN` content. Thai Kedmanee fallback tokens remain active in the command parser.
- **Strict Mode Isolation:**
  - **GUI Mode (`Google Sans` + BrandColors Light):** Point-and-click workflow with `lucide-react` icons (`#e37151`, `#de5833`, `#ffffff`, `#e5e5e5`, `#5b9e4d`, `#4495d4`).
  - **CMD Mode (`IBM Plex Mono` / `IBM Plex Sans Thai`):** Pure `#000000` zero-icon monochrome terminal (`KB-100%`), `--cmd-*` CSS tokens meeting WCAG 2.1 AA contrast, and minimal `REF` header.

## Flow
1. **Splash (`BootSplashScreen.tsx`):** Hydrates IndexedDB drafts and checks `/version.json` + Service Worker updates before entry.
2. **Home (`HomeScreen.tsx`):** Drag & drop or pick original D365FO `.xlsx` files (or continue with saved local templates), then choose **GUI Mode** or **CMD Mode**.
3. **Order / Export / Reference:**
   - **GUI Mode:** Point-and-click `Order › Export` workflow (`Header`, `LeftNavRail`, `GuiMatrixView`, `MatrixToolbar`, `MatrixCardGrid`, `ExportView`).
   - **CMD Mode:** Pure monochrome keyboard-only terminal (`OrderTerminalBar`, `CmdMatrixView`, `TerminalOpenMatrix`, `TerminalExportView`, `CommandDialog`, `CommandCheatsheetRail`) with `F1–F12` template switching, 2-character commands, and full-workspace `?` / `RF` / `ESC` command reference.
4. **Export (`exportAllAsZipForD365FO`):** Pre-flight check followed by individual `.xlsx` export or 1-click `.zip` containing separate `.xlsx` files per template with original D365FO filenames.

## Architecture (`v7.15.0`)
```text
src/
├── core/          # useOrderStore.ts (shared state, undo/redo, totals)
├── db/            # appDb.ts (Dexie IndexedDB)
├── application/   # setQuantities.ts (atomic Qty mutations)
├── parsers/       # d365Parser.ts, exportPatcher.ts
├── validators/    # cellRules.ts, preFlight.ts
├── modules/
│   ├── gui/       # GuiMatrixView.tsx, gui.css, index.ts
│   └── cmd/       # CmdMatrixView.tsx, cmd.css, index.ts
└── components/    # MatrixView.tsx (React.lazy mode dispatcher)
```

## CMD Mode 2-Character Commands
| Category | Commands |
| :--- | :--- |
| **Navigation** | `OR` Order · `EP` Export · `RF` / `?` Reference · `EX` Home · `TN`/`TP` Next/Prev template · `GT <id>` · `GL <line>` · `PN`/`PP` |
| **Export / Edit** | `ES` Export `.xlsx` · `EZ` Export `.zip` · `CL` Clear template · `UD`/`RD` Undo/Redo · `RM` Auto-round · `CP <s> <d>` · `FW <item>` |
| **Filter** | `SR <query>` Search · `GR <name|ALL>` Group · `FO` Ordered · `FM` Invalid Mult · `FA` Clear filter |
| **Day Codes** | `AL` All · `WD` Mon–Fri · `WE` Sat–Sun · `OD` Odd · `EV` Even · `1-5` · `2,4,6` |

## Tech Stack
- **Frontend:** Vite 5.4 · React 18.3 · TypeScript 5.6 · Tailwind CSS 3.4
- **Storage & Files:** Dexie.js (IndexedDB) · SheetJS (`xlsx`) · JSZip
- **PWA:** `vite-plugin-pwa` (offline-ready + update checks)
- **Icons:** `lucide-react` (GUI mode only; zero icons in CMD mode)

## Commands
```bash
npm install
npm run dev -- --port 5174   # Start local dev server
npm test                     # Run unit tests (node --test tests/commandParser.test.mjs)
npm run build                # Type-check (tsc -b) + production bundle (vite build)
```