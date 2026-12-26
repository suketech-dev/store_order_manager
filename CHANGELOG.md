# Changelog

All notable changes to **OrderDesk** (`store_order_manager`) are documented in this file.

## [7.16.0] - 2026-12-26

### Added
- Unified **Home** and **GUI** bottom status/shortcut panels (`<footer>`).
- Laptop-only full-screen shell with `< 1024px` mobile blocker on `HomeScreen`.
- `← Home` pill button inside `Header` replacing `LeftNavRail`.

### Changed
- Centralized all Import/Export/Template controls and modals (`ExportSummaryModal`, `ConfirmModal`) on `HomeScreen`.
- Unified pill UI (`rounded-full`) and BrandColors WCAG 2.1 AA contrast across Home and GUI (`QTY ONLY` pill `5.70:1`, `Header` `#111827` on `#4495d4`, Option-A outline mode cards, pill template tabs/toggles/`Qty` inputs/`Filtered Total` badge, promo pill contrast, uniform `tfoot` sticky row background).

### Removed
- Deleted unused `src/components/LeftNavRail.tsx`.
- Removed legacy `ES`, `EZ`, `EP` commands from CMD mode, `CommandCheatsheetRail`, `CommandDialog`, and tests.

## [7.15.0] - 2026-12-26

### Added
- Shared core hook `src/core/useOrderStore.ts` unifying templates, store metadata, undo/redo, `setQuantities`, `clearTemplateQty`, and totals for both GUI and CMD modes (PR #4).
- Separate module barrel entrypoints: `src/modules/cmd/index.ts` and `src/modules/gui/index.ts` (PR #4).
- Pure monochrome CSS tokens (`--cmd-*`) in `src/index.css` meeting WCAG 2.1 AA contrast (`#808080` = 5.32:1, `#767676` = 4.62:1 on `#000000`).
- Accessibility attributes: `scope="col"` on Export table headers and improved contrast in `OrderTerminalBar` / `TerminalExportView`.

### Changed
- **Modular Architecture:** Split `MatrixView.tsx` into zero-icon `src/modules/cmd/CmdMatrixView.tsx` and `src/modules/gui/GuiMatrixView.tsx`, leaving `MatrixView.tsx` as a thin dispatcher (PR #4).
- **CSS Isolation:** Split `src/index.css` into shared base (`index.css`), `src/modules/cmd/cmd.css`, and `src/modules/gui/gui.css` loaded in identical cascade order in `src/main.tsx` (PR #5, `a9d3b53`).
- **Performance:** Added `React.lazy` code-splitting for `CmdMatrixView` (`1.96 kB`) and `GuiMatrixView` (`29.92 kB`), cutting main `index.js` from `173.40 kB` to `131.37 kB` (-24.2%).
- **Pure 2-Character Day Codes:** Updated day selectors to `AL`, `WD`, `WE`, `OD`, `EV` and removed legacy `all`/`*`/`weekday`/`weekdays`/`weekend`/`odd`/`even` (`GR ALL` retained for group filter reset).
- **Minimal `REF` Header:** Hid store/date/summary/filter badges and `[F1]–[F7]` strip on `REF` screen, showing only `ORDERDESK V...` and `REF`.
- **Zero-Icon CMD Mode:** Removed `lucide-react`, colors, and `rounded-md` from `CommandDialog.tsx` (`0` icons across all pure CMD files).

## [7.14.3] - 2026-12-26

### Changed
- Removed module tabs (`notabs` patch, PR #2) and added `exportMode` command bar context (`cmd polish`, PR #3).
- Removed duplicate `readme.md` (`bc65aac`).
