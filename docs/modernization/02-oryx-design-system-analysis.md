# 02 — ORYX Live Design-System Analysis

> **Status:** planning document. The ORYX repository was inspected read-only from the local checkout at `~/Business/Personal/kumateck/ERP/oryx-live-desktop`.

## Source references

| Ref                                     | SHA                     | Date                             |
| --------------------------------------- | ----------------------- | -------------------------------- |
| `origin/testing` (**chosen reference**) | `a1466a65`              | 2026-11-10                       |
| `origin/main`                           | `10125edd`              | 2026-11-10 (ancestor of testing) |
| local `main` / `testing`                | `f38ed40c` / `98c57367` | 2026-11-06 (stale)               |

`apps/web/src/shared/{theme,forms,datatable}` are **byte-identical** across all four refs [V], so any of them is a safe source for these folders. Other parts of `shared/` (mostly `shared/formula`) differ between refs.

## 1. Theme: `apps/web/src/shared/theme` (16 files, about 900 lines)

**Settings model** [V]

- A Zod-validated object stored in `localStorage` under `oryx-appearance-v1`. Invalid stored data falls back to defaults.
- Fields: `mode`, `separateModes`, and `profiles.{light,dark}` (each with background, foreground, accent and font). Sizes: `uiFontSize` 12–20, `headerFontSize`, `codeFontSize`, `cornerRadius` 0–16. Also `density` (compact or comfortable), `contrast` 0–100, `reduceMotion`, `translucentSidebar`, `pointerCursors` and `fontSmoothing`.

**How it is applied** [V]

- `ThemeProvider` uses `useLayoutEffect` on `<html>` to set `data-theme`, `.dark`, `data-density`, `data-motion` and related attributes, then writes CSS variables.
- `createPalette()` mixes background and foreground hex values, scaled by contrast, to produce app variables (`--canvas`, `--rail`, `--sidebar`, `--surface-border`, `--hover`, `--selected`, `--focus`) plus the full shadcn variable set. There are 17 oklch accent presets.

**Interface tokens** (`createInterfaceTokens()`) [V]

- `--control-height`: 30 px compact, 36 px comfortable, with sm, xs and lg variants.
- `--table-cell-x/y`, `--card-padding`, `--layout-gap`, `--page-padding`, `--density-scale`.
- `interface.css` maps Tailwind `text-xs`…`text-4xl` onto **two** sizes (UI and heading). This gives a deliberately flat, dense enterprise type scale.

**Other CSS layers**

- `foundations.css`: a `--space-*` scale multiplied by density; breakpoints at 400, 600, 650 (shell-mobile), 850 and 1100.
- `document.css`: fixed print measurements that ignore density. This matters for VIPEX receipts.

**Assessment for VIPEX**

- **Adopt** the density, contrast and interface-token model, and the separate document/print scale.
- **Adapt**, rather than replace, VIPEX's appearance store (`src/stores/appearance-store.ts`), so users' saved preferences survive. Plan a one-off migration from VIPEX's 5 recipes and 7 base colours into profiles.
- **Reject** ORYX's two-size type scale as-is. VIPEX operational screens (pickup board, receipts on screen) need a larger heading tier. Keep three tiers: UI, section, display.

## 2. Application shell: `apps/web/src/components/shell` [V]

- `workspace-shell.tsx`: header, a 56 px icon rail with a 296/264/240 px secondary sidebar (hidden below 650 px), `main.content-scroller`, and footer. Uses React `<Activity>` to keep desktop tabs alive.
- Page headers and breadcrumbs live in `shared/navigation`. There is no shadcn `sidebar.tsx`.

**VIPEX today:** shadcn `ui/sidebar.tsx` (707 lines) plus `components/sidebar/navigation.tsx` (1,998 lines; a hand-maintained nav tree).

**Recommendation:** adopt the rail plus secondary-panel layout. Generate the nav tree from the permission catalogue (`src/shared/permissions/ui-metadata*.ts`) instead of the 1,998-line file. See 07.

## 3. FormWizard: `apps/web/src/shared/forms` [V]

- `<FormWizard form fields className>` takes a react-hook-form `UseFormReturn<T>` and a `readonly WizardField<T>[]`. It does **not** own the `<form>` element, submission or mutations, which is the right boundary.
- **25 `InputTypes`**, each dispatched to a `React.lazy` renderer: text, password, textarea, number, select (single or multiple, sync or async), checkbox, radio, switch, slider, date, date-range, month, month-range, time, upload, image, signature, rich-text (Tiptap), layout, and custom.
- **Typing:** `name: FieldPathByValue<TValues, ValueType>`, so a date field can only point at `Date | null`. Forms declare their fields `as const satisfies readonly WizardField<Values>[]`.
- **Async select:** `loadOptions(search, page, signal)`, 300 ms debounce, abort of superseded requests, retry, and the previous page kept on screen while the next loads.
- Each field subscribes only to its own error (`useFieldError`), which avoids re-rendering the whole form.
- **Gaps** [V]: no multi-step support, no form-level read-only mode, field arrays left to modules, no unsaved-changes guard outside desktop tabs.
- Tests: 14 files, about 45 cases (e.g. `form-wizard.test.tsx`, 12 cases).

## 4. DataTables: `apps/web/src/shared/datatable` (37 small files) [V]

| Table                | Purpose                | Key props                                                                                 |
| -------------------- | ---------------------- | ----------------------------------------------------------------------------------------- |
| `ServerDataTable`    | Server-paginated lists | `rows`, 1-based `page`, `pageSize`, `totalRows`, `onPageChange`, `sorting`                |
| `ClientDataTable`    | Small in-memory sets   | `rows`, `initialPageSize` 20, clamps the page                                             |
| `ListDataTable`      | No paging              | `rows`, `sortable`                                                                        |
| `DraggableDataTable` | Reordering             | `onReorder(rows,{id,from,to})`, dnd-kit, keyboard support and screen-reader announcements |

- **Common props:** `label`, `columns`, **required `getRowId`**, `loading`, `refreshing`, `error`, `onRetry`, empty title and description, `selection {selected:Set, onChange, isSelectable}`, `onRowOpen`, `toolbar` slot, `footer`, `columnToggle`, `maxHeight`, `fill`.
- **Row activation** ignores interactive elements, portals, text selection, modifier keys and anything marked `data-row-click="ignore"`. This is a good safety pattern.
- **Editable cells:** text, number, select, combobox and multi-select, committed on blur or Enter.
- **No filter model and no virtualization.** Column visibility is not persisted.
- **TanStack Table 9** APIs: `tableFeatures({...})`, `useTable(options, selector)`, `createColumnHelper<typeof features, T>()`, `table.FlexRender`. Only `shared/datatable` imports the library, so it is well encapsulated.
- Tests: 22 cases.

## 5. Data fetching [V]

RTK Query with `@rtk-query/codegen-openapi`. There are 21 generated domain files (64k lines). Modules use `enhanceEndpoints` to add tags and optimistic updates. The base query refreshes the token on 401 and retries.

**VIPEX** already uses RTK Query (one `createApi`, 76 `injectEndpoints` files), so **no library change is needed**. OpenAPI codegen is an option for VIPEX (Elysia exposes Swagger), but it is a separate, later decision (D-5).

## 6. Module architecture: `docs/module-architecture.md` [V]

- Each module has a manifest (id, permissions, routes), plus `components`, `hooks`, `lib`, `schemas`, `api`, `types`, `__tests__`.
- No module imports another module's internals.
- Pages stay under 200 lines.
- Routes are lazy-loaded.
- There is a migration-gate checklist.

This lines up with VIPEX's AGENTS.md. The **manifest** idea (permissions and route access declared beside the module) would let VIPEX generate its navigation and route guards. Adopt it in Phase 5.

## 7. ORYX stack versus VIPEX

| Package               | ORYX                     | VIPEX                            | Latest stable (npm, 2026-11-12) |
| --------------------- | ------------------------ | -------------------------------- | ------------------------------- |
| react                 | 19.3.0                   | 19.2.0                           | 19.3.1                          |
| router                | react-router 8.4.0       | react-router-dom 7.11.0          | 8.5.1                           |
| vite                  | ^8.3.1                   | 7.3.0                            | 8.3.8                           |
| tailwindcss           | ^4.3.3                   | 4.1.14 (and 4.2.2 nested)        | 4.3.5                           |
| @tanstack/react-table | ^9.2.4                   | 8.21.3                           | 9.3.1                           |
| react-hook-form       | ^7.89.0                  | 7.66.0                           | 7.92.0                          |
| zod                   | ^4.6.5                   | 4.1.12                           | 4.6.7                           |
| @hookform/resolvers   | ^5.9.1                   | 5.2.2                            | 7.0.6 (**major**)               |
| electron              | ^44.4.3                  | 37.10.3                          | 45.3.0                          |
| radix-ui              | ^1.6.7                   | 1.4.3                            | 1.8.1                           |
| test runner           | Vitest + Testing Library | `bun test` + react-test-renderer | —                               |

## 8. What to reuse, adapt or reject

| Item                                                            | Verdict               | Reason                                                                                                                         |
| --------------------------------------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Theme token and density model                                   | **Adapt**             | Merge into VIPEX's appearance store; keep VIPEX branding and saved preferences                                                 |
| `document.css` print scale                                      | **Adopt**             | VIPEX printing needs density-independent measurements                                                                          |
| Shell (rail plus panel)                                         | **Adapt**             | Use the VIPEX permission catalogue for navigation                                                                              |
| FormWizard core and field registry                              | **Adopt** (port)      | Clean boundary, strong typing, lazy fields                                                                                     |
| FormWizard date fields                                          | **Adapt**             | Must use VIPEX `DatePicker`/`DateTimePicker`/`DateRangePicker` (AGENTS.md)                                                     |
| Rich text (Tiptap)                                              | **Reject for now**    | No VIPEX need found; it would add a heavy dependency                                                                           |
| Table contracts (`getRowId`, selection, states, row activation) | **Adopt**             | Fills VIPEX gaps A-10 and A-11                                                                                                 |
| TanStack Table 9                                                | **Adopt**, in Phase 2 | Latest stable; ORYX code ports with less effort                                                                                |
| Lack of filters and virtualization in ORYX                      | **Improve**           | VIPEX already has server filters and react-virtual; keep both                                                                  |
| RTK OpenAPI codegen                                             | **Defer**             | Large change across 76 API files; decide separately (D-5)                                                                      |
| Vitest                                                          | **Reject**            | Would add a second test runner; keep `bun test` and add `@testing-library/react`, which runs under Bun with happy-dom (see 09) |
