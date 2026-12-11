# Data Tables (Current Implementation)

Phase 2 of the modernization programme (backlog B-20 to B-22) on `feat/vipex-design-system-v2`.
Plan: `docs/modernization/04-datatable-migration-plan.md`.

## Summary

| Item                                                               | State                                                                                                                    |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| TanStack Table                                                     | **9.3.1** (was 8.21.3). Imported only by `src/shared/datatable/lib/engine.ts` (ESLint `no-restricted-imports`).          |
| Existing `<DataTable>` (`src/components/datatable`, 61 call sites) | Unchanged props and UI. Its engine now runs on TanStack 9 through `@/shared/datatable`.                                  |
| Column files (69)                                                  | One import line changed: `ColumnDef` → `VxColumnDef` from `@/shared/datatable`. Column object shapes are unchanged.      |
| New tables (`ServerDataTable`, `ClientDataTable`)                  | Built and tested in `src/shared/datatable`. First page: Inventory Tasks (`ClientDataTable`, see `docs/PAGE_LAYOUTS.md`). |
| `src/components/datagrid`                                          | Deleted with its demo files (`pages/(private)/dashboard/column.tsx`, `data.ts`); none were routes or imported.           |

## Writing columns

```ts
import type { VxColumnDef } from '@/shared/datatable';

const columns: VxColumnDef<ParcelRow>[] = [
  { accessorKey: 'bookingCode', header: 'Booking' },
  {
    id: 'charge',
    accessorFn: (row) => row.chargePsw,
    header: 'Charge',
    cell: ({ getValue }) => formatMoney(getValue()),
    size: 120,
  },
];
```

`VxColumnDef<TData, TValue = any>` accepts the same object shape as TanStack 8 (`accessorKey`, `accessorFn`, `id`, `header`, `cell`, `size`, `meta`, `enableSorting`, `enableHiding`). `vxColumns<TData>()` gives the typed column helper. To render a table outside the shared components (tests), use `useTable({ features: vxFeatures, data, columns })` and `flexRender` from `@/shared/datatable`.

### Right-aligned number columns

Set `meta: { align: 'right' }` on a column to right-align its heading and cells with tabular
figures (`columnAlignClass` in `src/shared/datatable/lib/column-align.ts`). Reports Center tables
set it automatically on columns whose filled cells are all numbers or amounts; the audit evidence
page sets it on amount columns.

## Legacy `<DataTable>` (all existing pages)

Props, modes (`server`, `client`, `grid`), the 3-second server search debounce, toolbar, size switch, column "View" menu, pagination text and virtualization are unchanged. Internally:

- `useDataTable` calls TanStack 9 `useTable` with the shared `vxFeatures` (sorting, column and global filtering, pagination, selection, visibility, sizing). Client row models run only when the table is not in manual (server) mode, matching the v8 options it replaced.
- Components read state through `table.state` instead of `table.getState()`.

**Decision (differs from the plan):** the plan proposed re-implementing `<DataTable>` on top of the new components. That would change all 61 tables at once (zebra rows, footer layout, selection column), against the zero-regression rule. Instead the legacy table moved only its engine. Pages move to the new tables one by one, each with its own QA, starting with the pilot.

## New tables (`@/shared/datatable`)

Ported from ORYX Live, adapted to VIPEX tokens and the `{data, meta}` envelope.

| Component         | Use                                                                |
| ----------------- | ------------------------------------------------------------------ |
| `ServerDataTable` | Backend paging (and optional sorting). Pair with `useServerTable`. |
| `ClientDataTable` | Lists returned whole; sorts and pages in the browser.              |

Common props: `label` (accessible caption), `tableId` (remembers column choices), `columns`, `getRowId` (**required**), `loading` (first load: skeleton rows), `refreshing` (refetch: rows stay, dimmed, "Updating…"), `error` + `onRetry`, `emptyTitle` / `emptyDescription`, `selection` (`ReadonlySet<string>` keyed by row id, survives paging and refetch; `isSelectable`), `onRowOpen`, `rowClassName`, `toolbar`, `bulkActions` (replaces the toolbar while rows are selected), `footer`, `columnToggle`, `maxHeight` (sticky header).

Behaviour:

- **Row open** (`onRowOpen`): click or Enter on a focused row. Clicks on buttons, links, inputs, menu items, checkboxes, comboboxes, tabs, `[data-row-click="ignore"]`, portals (menus or dialogs opened from the row), selected text, modifier clicks and non-primary buttons are ignored.
- **Server paging:** `useServerTable({ pageSize, sorting, filters, resetKey })` returns page, size, sorting, `search` / `setSearch` (debounced **300 ms**) and `request`, a `PaginationRequestDto` for the RTK Query hook. Changing search, filters or `resetKey` returns to page 1. If rows are deleted and the page is past the end, the table asks for the last page once the data settles. `pageMetaFromServer(meta, requested, rowsOnPage)` reads VIPEX's `meta` safely.
- **States:** skeleton on first load; error with Retry when nothing loaded; a "Showing the last loaded rows" notice when a refetch fails; empty title and description.
- **Columns menu:** the last visible column cannot be hidden; "Show all" resets. Choices are stored in `localStorage` under `vx-table:{tableId}:v1` (guarded; corrupt values are ignored).
- **Text wrapping:** the new tables carry `data-wrap="words"`, which exempts them from the global `table-content.css` policy (`overflow-wrap: anywhere`, which splits words in narrow tables). Headers do not wrap; cells wrap between words up to 24rem; a table wider than its card scrolls sideways. Legacy tables keep the global policy.
- **Footer:** "from–to of total", selected count, rows per page (always includes the size in use), and page buttons with gaps.
- **Default page size (2026-12-11):** every table opens at **30 rows**. `DEFAULT_PAGE_SIZE` in `src/shared/datatable/lib/pagination.ts` is the single value used by `useServerTable`, `ClientDataTable`, the legacy `useDataTable`, `buildServerPaginationParams`, and the parcel, cashier, approval and customer lists that keep their own paging state. Pages no longer set their own starting size; users can still pick 10, 20, 50 or 100. Lookup and search requests that are not a table page (for example "first 20 matches" pickers and history panels) keep their own limits.

- **Row actions (2026-12-11):** a row with more than one action uses `RowActionsCell` from `@/shared/datatable`. The row's main action for its current state (for example **Receive at Source**, **Approve**, **Print**, **Edit**) stays a button; every other action sits in the ⋮ menu beside it, whose accessible name says what it acts on ("Return actions", "Parcel actions"). Menu entries take `onSelect` or an in-app `href`; `hidden` leaves out actions the row or user cannot take, `disabled` greys out actions blocked while a save runs, and `destructive` marks reject, cancel and deactivate entries in red. Ready-made items such as `ViewParcelDetailsMenuItem` go in as children and come first. The menu renders nothing when it has no visible entries, and clicks in the cell never open the row. Rows with a single action keep a plain button. Inline editors inside a row (stock count lines, tax export Add/Remove) are not row actions and are unchanged. `rowActionLabels(cell)` lists a cell's visible menu labels without opening it, for tests.
  Converted: Returns to Source, call-centre assignment, delivery change requests, delivery reversal, rider-assigned deliveries, reconciliation cases, shelf pickup reassignment, storage clearances, cashier second receivers, fleet vehicles, fuel log approvals, downtime workflows, work orders, shift rosters, compliance ops, dispatch board, load matching, inventory approval requests, tasks, stock request lines, reservations, notification campaign approvals, dispatches, providers, templates, procurement demand and request approvals, suppliers, bank settlement approvals, self-service queue, leave requests, payroll cycles and payroll input approvals. Tables that already used a ⋮ menu (Home Delivery Dispatch, Delivery Cashier, Discrepancies, parcel status, in-transit, reprint, returned rider parcels, users, employees) are unchanged.

### Server search modes (load protection)

`useServerTable({ searchMode })` decides when a typed search reaches the server:

| Mode                  | When the request is sent                                                 | Use for                                                                                                                                                                                                                                           |
| --------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `debounced` (default) | 300 ms after typing stops                                                | Light lists (HR, procurement, inventory, reconciliation)                                                                                                                                                                                          |
| `submit`              | Only on Enter or the **Search** button; clearing the box applies at once | Expensive searches. **Parcel search must use it**: on the server it runs on the 3-connection heavy-read pool with a 20 s cap (`docs/performance/16-implementation-progress.md`), so a request per typing pause could queue other users' searches. |

`FilterBar`'s `search.onSubmit` renders the box inside a form with a **Search** button; pass `submitSearch` from `useServerTable`. `searchPending` is true while the box holds text that has not been searched yet. Waiting for Pickup uses `submit`, which sends the same number of searches as development's search form. The client never polls from these hooks; polling stays where development configured it.

## Grouped cells (standard)

Related fields share **one column with labelled lines** instead of one column each. This keeps tables narrow enough to read without sideways scrolling and gives every screen the same reading order.

| Column       | Lines (in order)                                                                     | Component            |
| ------------ | ------------------------------------------------------------------------------------ | -------------------- |
| **Customer** | Receiver, Telephone, (Receiving staff), (2nd receiver, Telephone), Sender, Telephone | `ParcelCustomerCell` |
| **Route**    | Source, Location, Destination, Location (pickup location → receiving office)         | `ParcelRouteCell`    |
| **Parcel**   | Details, Content                                                                     | `ParcelContentCell`  |

### Choosing groups and headers

The parcel groups above are examples of a rule that applies to every table in every module:

1. **Group fields that answer one question** about the row: who (party), where (route, place), what (item), how much (amounts), when (dates), who did it (actor and time), state (status and its reason).
2. **Name the column after the question, in one plain noun:** Customer, Employee, Supplier, Vehicle, Driver, Route, Item, Product, Location, Amounts, Charges, Payment, Dates, Period, Approval, Recorded, Status. Do not join field names ("Name / Phone", "From / To"): the line labels already show them.
3. **Line labels are the field names** ("Telephone", "Staff no.", "Plate"). The first line is the identifying value and is `strong`.
4. **Keep on their own** the row identifier (booking code, reference, number), anything used to sort or filter on its own, a single amount that people scan down the column, and action/selection columns.
5. **Two to five lines** per group. Split larger groups.
6. A grouped column keeps the sort key (`accessorKey` or `accessorFn`) of its first field, so server sort and CSV export still work.

Common groups:

| Header              | Lines                                                 | Typical tables                    |
| ------------------- | ----------------------------------------------------- | --------------------------------- |
| Employee            | Name, Staff no., Department, Position                 | HR, payroll, users                |
| Supplier            | Name, Contact, Telephone, Email                       | procurement, inventory receipts   |
| Vehicle             | Plate, Make/model, Type                               | fleet                             |
| Driver              | Name, Telephone, Licence                              | fleet trips                       |
| Item / Product      | Name, SKU/code, Category, Unit                        | inventory, procurement            |
| Location            | Branch, Location, Warehouse                           | inventory, users                  |
| Route / Movement    | From, To (Source, Destination)                        | transfers, trips, stock movements |
| Quantity            | Requested, Approved, Issued, Unit                     | stock requests, procurement       |
| Amounts             | Charge, Paid, Outstanding (or Debit, Credit, Balance) | cashier, accounting               |
| Period              | Start, End (or Date, Cycle)                           | payroll, accounting, reports      |
| Recorded / Approval | By, At (and Note)                                     | audit, approvals, adjustments     |
| Status              | Status badge, then reason or step                     | any workflow                      |

- The parcel cells live in `src/features/operations/parcel/components/parcel-party-route-cells` and are built on the generic `StackedCell` from `@/shared/datatable` (`lines: { label, value, strong?, adornment? }[]`, optional `footer`). Use `StackedCell` for groups in other modules (for example Employee: name, staff no., department).
- `StackedCell` renders a description list (`<dl>`), so screen readers read each label with its value. Empty values show `-`; `null` lines are skipped.
- Options on `ParcelCustomerCell`: `showSender` (default on), `showSecondReceiver`, `showHomeDelivery`, `showStorageFee` (off where the Booking column already shows the fee). The CS call-sender badge sits on the Receiver line.
- Sorting: a grouped column keeps the server sort key of its first field where the old column had one (Call-centre assignment's Customer column sorts by `receiverName`).

Tables on the standard: parcel status (call centre), call-centre assignment, waiting for pickup, receiver cashier, in transit (incoming and outgoing), processed consignments, receive parcels, pickup queue, sender payments, discrepancies, uncollected, Super Search. The in-transit **From/To** route cell was replaced by the shared Route cell (labels are now Source / Destination).

**Not built yet** (planned with the pilot screens): virtualization above 200 rows, draggable rows, permission-filtered bulk actions.

## ORYX-style look and behaviour (2026-12-10)

Shared tables (`ServerDataTable`, `ClientDataTable` and everything on `src/components/ui/table.tsx`)
follow the ORYX Live Desktop table:

- **Height:** tables fill the page with the header and footer fixed; see
  [Full-height lists](PAGE_LAYOUTS.md#full-height-lists). `fill` is on unless `maxHeight` is set.
- **Look:** a muted header band with wrapping headings and no header border, zebra rows
  (`ZEBRA_ROW`, `even:bg-muted/40`), and cell padding from the density tokens
  (`--table-cell-x`, `--table-cell-y`), so the Compact / Comfortable setting still applies. Cells
  wrap long text instead of being cut at 24rem.
- **Two-line cell:** `TwoLineCell` shows a main line and muted second lines (empty values are
  skipped; an empty main line shows `-`). Screen readers hear the label from `srLabel`. Used for
  the parcel Customer, Parcel and Route columns and the In Transit Consignment column.
  `StackedCell` keeps its labelled lines with smaller muted labels.
- **Bulk actions:** a list whose rows have a bulk action uses the table's `selection` checkbox
  column (select-all for the page in the header) and passes its buttons as `bulkActions` inside
  `SelectionActions`. The buttons appear in the toolbar only once a row is ticked, with
  "n parcels selected" and **Clear**. Nothing about the actions themselves changed. Lists:
  In Transit (Receiving Branch) **Mark n arrived** (up to the existing bulk limit), Processed
  Consignments **Create consignment** (rows for other destinations cannot be ticked once one is
  chosen), call-centre parcel status **Record outcome** and print, Parcel Assignment **Assign**,
  Home delivery dispatch (rider and **Dispatch**), Rider returns **Redispatch**, and Procurement
  demands.

## Clients

Web and desktop (which loads the web app). The native mobile app does not use these tables. No API, permission or print change.

## Tests

- `src/shared/datatable/lib/datatable-lib.test.ts`: paging arithmetic, meta reading, selection across pages, request mapping, column-visibility storage (including corrupt storage), row-open guard.
- `src/shared/datatable/components/data-table.test.tsx`: server and client tables (rows, caption, range, loading, error and retry, stale notice, empty, selection, sorting only when supported, focusable rows) and the legacy `<DataTable>` in client and server mode on TanStack 9.

- `src/shared/datatable/lib/column-align.test.ts`: `meta.align: 'right'` gives right-aligned tabular figures.
- `src/shared/datatable/components/two-line-cell.test.tsx`: `TwoLineCell` labels, empty lines and dash; `SelectionActions` hidden at 0, count wording, actions and Clear.

Not automated (no DOM test library in the repo): search debounce timing, keyboard interaction, column menu persistence across reloads. Covered by the QA list below.

## QA scenarios

1. Every existing table page (for example Waiting for Pickup, Users, Branches, Inventory Products) shows the same columns, empty state, pagination text and controls as before.
2. Server tables still page, sort and search (search fires about 3 s after typing, as before).
3. Selection checkboxes in existing tables still select rows and update "n of m row(s) selected".
4. `bun run lint` fails if a file outside `src/shared/datatable/lib/engine.ts` imports `@tanstack/react-table`.
5. A list with bulk actions shows no bulk buttons until a row is ticked; ticking the header box selects the page and shows "n … selected", the action button and Clear; Clear hides them again.
6. Rows alternate shading, the heading band stays at the top while rows scroll, and the Customer, Parcel and Route cells show the name or detail on the first line with smaller muted lines below.
7. On a Reports Center report and the audit evidence page, amount and count columns (heading and cells) are right-aligned; text columns stay left.
