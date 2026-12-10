# 04 — DataTable Migration Plan

> **Status:** steps 2.1–2.5 implemented 2026-11-12 (uncommitted, worktree only); current behaviour in `docs/DATATABLE.md`.
> Differences from this plan:
>
> - The legacy `<DataTable>` moved only its engine to TanStack 9 (via `@/shared/datatable`) instead of being re-implemented on the new components, so the 61 existing tables do not change visually. Pages adopt `ServerDataTable` / `ClientDataTable` one at a time (5.x).
> - 69 column files changed one import (`VxColumnDef`), not 72; two "columns" files were the deleted datagrid demo.
> - The legacy server search debounce stays at 3 s (unchanged behaviour); the new `useServerTable` uses 300 ms.
> - Not built yet: virtualization above 200 rows, draggable rows, permission-filtered bulk actions (with the pilot).
> - §5 tests 4 and 8 (debounce timing, keyboard) are manual: the repo has no DOM test library.

## 1. Current VIPEX table [V]

- Location: `src/components/datatable/`, 936 lines: `index.tsx` 90, `useDataTable.ts` 196, `types.ts` 87, `server.ts` 39, and `components/*`.
- Props: a discriminated union `mode: 'server' | 'client' | 'grid'` (`types.ts:18-63`). `grid` has **0 users**.
- Server mode: manual pagination, sorting and filtering; debounced search; `onRequestChange(PaginationRequestDto)`; `meta` from the backend `{totalRecords,totalPages,page,pageSize,...}`.
- Call sites: **61 files** (37 server, 27 client). **72 files** outside the folder import `@tanstack/react-table`, nearly all for `ColumnDef` in `use-*-columns.tsx` hooks.
- Gaps:
  - selection is internal only, with no `getRowId`;
  - no `refreshing`, `onRetry` or row-open handling;
  - virtualization is off and fixed at 600 px;
  - column visibility is not persisted;
  - the types import `@/server/types/pagination.types` (A-09).

## 2. TanStack Table 8 → 9 decision

Latest stable on npm is **9.3.1** (2026-11-12); v8 is in maintenance [V].

| Option                                                       | Cost                  | Risk                                     | Decision   |
| ------------------------------------------------------------ | --------------------- | ---------------------------------------- | ---------- |
| Stay on v8 and adapt ORYX contracts                          | Low now; rework later | Ports drift from ORYX; v8 is end-of-line | Rejected   |
| Big-bang upgrade of all 72 column files                      | High                  | High                                     | Rejected   |
| **Upgrade inside `shared/datatable`, with a column adapter** | Medium                | Medium, isolated                         | **Chosen** |

v9 changes that affect VIPEX [V from ORYX usage; A for the full list until the changelog is reviewed at implementation time]:

- `useReactTable` → `useTable(options, selector)` with explicit `tableFeatures({...})`.
- `ColumnDef<TData, TValue>` → `ColumnDef<typeof features, TData, TValue>`.
- `flexRender(...)` → `table.FlexRender` (a free function is still available).
- Row models are opted into per feature (`createSortedRowModel()`, and so on).

**Compatibility approach [P]**

- `src/shared/datatable/columns.ts` exports `type VxColumnDef<TData, TValue = unknown> = ColumnDef<typeof vxFeatures, TData, TValue>`.
- Call-site column hooks change one import line: `import type { VxColumnDef } from '@/shared/datatable'`.
- Column helpers keep the v8 object-literal shape (`accessorKey`, `header`, `cell`), which v9 still accepts. **Verify this in the Phase 2 spike before committing to the plan.**

Because both versions cannot coexist under one package name, the upgrade is a **single atomic Phase 2 commit**: `bun.lock`, the shared folder, and the 72 import-line changes. The tests in §5 gate it.

## 3. Target architecture [P]

```
src/shared/datatable/
  index.ts                         public API (only entry point)
  features.ts                      vxFeatures = tableFeatures({sorting, visibility, sizing, selection, filters})
  components/
    server-data-table.tsx          ORYX contract + VIPEX serverFilters/search
    client-data-table.tsx
    list-data-table.tsx
    draggable-data-table.tsx       dnd-kit
    data-table-view.tsx / head / body / row / footer / states
    virtual-body.tsx               from VIPEX components/virtual.tsx; on when rows > 200
    column-toggle.tsx              persisted
    toolbar.tsx                    search (debounced, abortable) + filter slot + bulk-action slot
  hooks/
    use-server-table.ts            page/pageSize/sort/search/filters → RTK Query args; resetKey
    use-row-selection.ts           ReadonlySet<string> keyed by getRowId; survives paging
    use-column-visibility.ts       localStorage `vx-table:{tableId}:v1`, wrapped in try/catch
  lib/
    pagination.ts                  maps the backend meta (VIPEX envelope) to totalRows
    row-activation.ts              ORYX guard (interactive elements, portals, modifiers)
  adapters/
    legacy-data-table.tsx          `<DataTable mode=...>` → new tables (keeps the 61 call sites working)
```

Prop contract (common):

- `label`, `tableId` (persistence key), `columns`, **`getRowId` (required)**, `loading`, `refreshing`, `error`, `onRetry`;
- `emptyTitle`, `emptyDescription`, `selection?`, `onRowOpen?`, `toolbar?`, `bulkActions?`, `footer?`;
- `stickyHeader` (default on), `maxHeight | fill`, `density` (taken from theme tokens).

Server tables:

- Keep VIPEX's `{data, meta}` envelope and `PaginationRequestDto`. **No backend contract change.**
- Search is debounced at 300 ms. Stale requests are cancelled by RTK Query argument changes; manual `fetch` callers pass an `AbortSignal`.
- After a mutation, the cache is invalidated through existing `providesTags` and `invalidatesTags`; there is no manual refetch.

Permissions: `bulkActions` and row actions are declared with a `permission` key and filtered by `usePermittedActions`. **The backend still enforces authorization**; this is UI gating only.

## 4. Migration sequence

| Step | Scope                                                                                                  | Exit criteria                                                                 |
| ---- | ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| 2.1  | Spike: v9 in a scratch branch; port the ORYX tables; run the VIPEX column hooks through `VxColumnDef`  | Typecheck passes on 5 representative column files                             |
| 2.2  | Build `src/shared/datatable` with tests                                                                | The §5 tests pass                                                             |
| 2.3  | Legacy adapter: re-implement `src/components/datatable/index.tsx` on top of the new tables, same props | All 61 call sites compile unchanged; visual diff limited to tokens            |
| 2.4  | Upgrade to TanStack 9 and change the 72 column-file imports (one commit)                               | `lint`, `typecheck`, `build:web` and tests pass; the CI contract is unchanged |
| 2.5  | Delete `src/components/datagrid`                                                                       | No importers (already verified)                                               |
| 5.x  | Migrate call sites from the adapter to explicit tables, module by module, starting with the pilot      | Each module passes its own QA checklist                                       |

**Representative integration (pilot):** `src/features/operations/parcel/components/parcel-waiting-pickup/parcel-waiting-pickup-page.tsx:71` becomes `ServerDataTable`:

- `getRowId={(r) => r.id}`;
- selection kept across pages, for bulk SMS or handover;
- `onRowOpen` opens the pickup verification dialog;
- the toolbar holds the existing search form;
- `serverFilters` stay unchanged;
- `refreshing` comes from RTK `isFetching`.

## 5. Tests (bun test with `@testing-library/react` and happy-dom; see 09)

1. Server table: requests page _n_ with the correct `PaginationRequestDto`; returns to page 1 when `resetKey` or a filter changes; clamps when `totalRows` shrinks.
2. Selection keyed by `getRowId` survives a page change and data refetch; `isSelectable` is respected.
3. Row activation ignores button, link, menu-portal and text-selection clicks.
4. Search debounce: 3 keystrokes within 300 ms produce 1 request.
5. Loading, refreshing, empty, error and retry render the right states; retry calls `onRetry`.
6. Column visibility persists and reloads; corrupt storage falls back to defaults.
7. Virtualization turns on above the threshold; sticky header stays visible.
8. Keyboard: Tab reaches the row action; Enter on a focused row opens it; draggable rows reorder with the keyboard and announce the move.
9. Legacy adapter snapshot: same rows, columns and pagination text as today for 3 call sites.
10. The existing call-center columns test (one known failure, see 01 §3) is triaged separately and not masked.

## 6. Acceptance criteria

- All 61 existing tables render with no behaviour change (manual P0 list in 09).
- The pilot table supports selection across pages, persisted columns, retry and row-open.
- `@tanstack/react-table` is imported **only** from `src/shared/datatable` (lint rule `no-restricted-imports`).
- Rendering 1,000 client rows with virtualization is < 50 ms commit in the React Profiler (baseline measured in the 2.1 spike).
