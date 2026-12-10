# Inventory Implementation (Current)

## Scope

This document covers the current inventory implementation in `vipex_app`, including:

- multi-unit per-product conversions (base-unit ledger model)
- location hierarchy with typed locations
- stock requests with partial fulfillment and auto allocation
- stock reconciliation/cycle-count sessions with approval and adjustment posting
- request and transfer acknowledgement ledgers (partial receipt confirmation + variance capture)
- recoverable maintenance lifecycle
- location-scoped inventory dashboard
- reorder intelligence (min-level gap + suggested source locations)
- daily inventory automation (expiry sweep + optional email alerts)
- inventory monitoring dashboard for rollout
- UI page map (independent list/create/detail pages)
- permissions and route access

Date aligned to implementation: **April 9, 2026**.

Related document:

- `docs/PROCUREMENT_ORCHESTRATION_IMPLEMENTATION.md` (demand -> quote -> PO -> goods receipt orchestration)
- `docs/INVENTORY_RESERVATION_ALLOCATION_ENGINE.md` (reservation ledger + policy-driven allocation + issue flow)
- `docs/INVENTORY_LOT_FEFO_ENGINE.md` (lot/batch tracking + true FEFO allocation + lot-aware issue)
- `docs/INVENTORY_ROLLOUT_RUNBOOK.md` (phased branch rollout + monitoring operations)
- `docs/INVENTORY_STAGING_EXECUTION_CHECKLIST.md` (staging execution and UAT checklist)

## Core Design Principles

1. **All stock quantities are persisted in smallest/base unit**.
2. **Displayed quantities are formatted into best unit breakdown** using each product’s configured conversion chain.
3. **Location model uses one table with enum type and parent hierarchy**:
   - `MAIN_STORE = 0`
   - `BRANCH_STORE = 1`
   - `CONSUMPTION_LOCATION = 2`
4. **Requests and transfers support partial fulfillment**.
5. **Recoverability is product-level configuration** (`products.is_recoverable`).
6. **Pages remain independent** (list, create, detail/edit separated).

## Enums (Numeric)

Source: `src/db/schemas/enums.ts`

### Existing inventory enums

- `StockMovementType`: `RECEIPT=0`, `ISSUE=1`, `ADJUSTMENT=2`, `TRANSFER_OUT=3`, `TRANSFER_IN=4`
- `StockAdjustmentReason`: `DAMAGE=0`, `LOSS=1`, `FOUND=2`, `RECOUNT=3`, `EXPIRED=4`, `OTHER=5`
- `TransferStatus`: `PENDING=0`, `IN_TRANSIT=1`, `COMPLETED=2`, `CANCELLED=3`, `PARTIALLY_FULFILLED=4`
- `StockRequestStatus`: `DRAFT=0`, `SUBMITTED=1`, `APPROVED=2`, `PARTIALLY_FULFILLED=3`, `FULFILLED=4`, `REJECTED=5`, `CANCELLED=6`
- `InventoryLocationType`: `MAIN_STORE=0`, `BRANCH_STORE=1`, `CONSUMPTION_LOCATION=2`
- `UnitOfMeasure`: `PIECE=0`, `BOX=1`, `CARTON=2`, `KG=3`, `LITER=4`, `METER=5`, `PACK=6`, `DOZEN=7`
- `StockLotStatus`: `ACTIVE=0`, `EXPIRED=1`, `QUARANTINED=2`, `DEPLETED=3`

### New maintenance enums

- `InventoryMaintenanceIssueType`: `MAINTENANCE=0`, `DAMAGE=1`, `MISSING=2`
- `InventoryMaintenanceStatus`: `OPEN=0`, `CLOSED=1`

## Data Model

### Product + Unit Conversion

- `products`
  - includes `unit_of_measure` (base unit)
  - includes `is_recoverable` (boolean)
  - includes `min_stock_level`
- `product_unit_conversions`
  - one row per product/unit with `factor_to_base`
  - enforced chain validation at service/form layer

### Location Hierarchy

- `inventory_locations`
  - `location_type` enum
  - `parent_location_id` self-reference

### Stock Ledger

- `stock_levels` (current balances by product/location)
- `stock_movements` (audit log by movement type)
- `stock_lots` (lot-level balances by product/location/batch)
- `stock_lot_movements` (lot-level movement ledger)
- `stock_adjustments`
- `stock_transfers` (`fulfilled_quantity` supports partial transfer)

### Requests

- `stock_requests`
- `stock_request_lines` (`requested_quantity`, `fulfilled_quantity`)

### Maintenance Lifecycle

- `stock_maintenance_records`
  - issue type, open/closed status
  - quantity, quantity returned, quantity disposed
  - created/resolved audit fields

## Migrations

- `0028_inventory_location_hierarchy_partial_transfers.sql`
- `0030_product_unit_conversions.sql`
- `0031_stock_requests.sql`
- `0032_inventory_dashboard_maintenance_allocation.sql`
- `0034_inventory_reservation_allocation_engine.sql`
- `0035_inventory_lot_fefo_engine.sql`
- `0036_procurement_grn_lot_capture.sql`
- `0037_inventory_stock_count_reconciliation.sql`
- `0038_inventory_acknowledgement_reorder_engine.sql`
- journal updated in `drizzle/meta/_journal.json`

## Backend API Surface

Base prefix: `/inventory`

### Dashboard

- `GET /dashboard/location-summary`
  - query: `companyId`, optional `locationId`, optional `lowStockLimit`
  - returns scoped totals, low-stock list, open maintenance list, scoped location IDs

### Products

- `POST /products` supports `isRecoverable`
- `PATCH /products/:id` supports `isRecoverable`
- product responses include conversion rows and recoverability

### Stock Requests

- `GET /stock-requests`
- `GET /stock-requests/:id`
- `POST /stock-requests`
- `POST /stock-requests/:id/submit`
- `POST /stock-requests/:id/approve`
- `POST /stock-requests/:id/reject`
- `POST /stock-requests/:id/fulfill` (manual line fulfillment)
- `GET /stock-requests/:id/allocation?lineId=...` (source suggestion)
- `POST /stock-requests/:id/auto-fulfill` (multi-source partial allocation)
- `POST /stock-requests/:id/lines/:lineId/acknowledge` (partial receipt acknowledgement by requester)

### Stock Maintenance

- `GET /stock-maintenance`
- `GET /stock-maintenance/:id`
- `POST /stock-maintenance`
- `POST /stock-maintenance/:id/resolve`

### Stock Lots

- `GET /stock-lots`
- `GET /stock-lots/analytics`
- `GET /stock-lots/:id`
- `GET /stock-lots/:id/traceability`
- `POST /stock-lots`
- `PATCH /stock-lots/:id/status`
- `GET /stock-lot-expiry/alerts`
- `POST /stock-lot-expiry/sweep`
- `POST /automation/run-daily`
- `GET /monitoring/summary`

### Stock Count Sessions (Cycle Count / Reconciliation)

- `GET /stock-count-sessions`
- `GET /stock-count-sessions/:id`
- `POST /stock-count-sessions`
  - supports optional `productIds[]` to run scoped cycle counts (partial SKU count)
- `PATCH /stock-count-sessions/:id/lines/:lineId`
- `POST /stock-count-sessions/:id/submit`
- `POST /stock-count-sessions/:id/approve`

### Stock Transfer Receipt Acknowledgement

- `POST /stock-transfers/:id/acknowledge-receipt`
  - captures accepted qty, damaged qty, missing qty
  - auto-posts variance deduction at destination stock when damaged/missing > 0

### Reorder Intelligence

- `GET /reorder-suggestions`
  - returns min-level reorder gaps per product/location
  - includes top suggested source locations using hierarchy-aware prioritization

### Procurement -> Inventory Lot Capture

- `POST /procurement/goods-receipts` now persists line-level lot metadata:
  - `batchNumber`
  - `supplierBatchNumber`
  - `manufacturedAt`
  - `expiryDate`
  - linked `lotId` (FK to `stock_lots`)
- Goods receipt posting now:
  1. upserts lot by `company + product + location + batch`
  2. writes lot movement and stock movement with `lotId`
  3. re-runs allocation for open/short reservations on received products

## Business Flow Logic

### A) Request lifecycle

`DRAFT -> SUBMITTED -> APPROVED -> PARTIALLY_FULFILLED -> FULFILLED`

Alternative: `SUBMITTED -> REJECTED`

Rules:

- manager can fulfill partially
- remaining can be fulfilled later
- request status recalculates from line fulfillment totals

### B) Auto allocation algorithm (request line)

1. load candidates with available stock for product
2. exclude requester location itself
3. prioritize:
   - `requestedToLocationId` (if present)
   - `MAIN_STORE`
   - `BRANCH_STORE`
   - others
4. fulfill from each source until remaining is zero or sources are exhausted
5. write `TRANSFER_OUT` and `TRANSFER_IN` movements
6. update source and requester `stock_levels`
7. update request line and request status
8. on replenishment (e.g., procurement GRN), open/short reservations are auto-retried

### C) Maintenance lifecycle

Open record:

- validates product/location/company
- for `MAINTENANCE` issue type, product must be recoverable
- deducts stock immediately from location (`ISSUE` movement)

Resolve record:

- validates returned/disposed arithmetic equals recorded quantity
- non-recoverable products cannot return quantity
- missing records cannot return quantity
- returned quantity is re-added to stock (`RECEIPT` movement)
- record is closed with resolver audit

## UI Architecture (Independent Pages)

### Inventory overview

- `/inventory` -> dashboard page (not redirect)

### Stock requests

- list: `/inventory/stock-requests`
- create: `/inventory/stock-requests/new`
- detail: `/inventory/stock-requests/view/:id`
- fulfill line: `/inventory/stock-requests/fulfill/:requestId/:lineId`

### Stock maintenance

- list: `/inventory/stock-maintenance`
- create: `/inventory/stock-maintenance/new`
- detail/resolve: `/inventory/stock-maintenance/view/:id`

### Existing stock pages retained

- levels, movements, adjustments, transfers remain independent pages

### Stock lot operations pages

- list: `/inventory/stock-lots`
- create: `/inventory/stock-lots/new`
- detail: `/inventory/stock-lots/view/:id`
- traceability: `/inventory/stock-lots/traceability/:id`
- expiry alerts: `/inventory/stock-lots/expiry-alerts`
- analytics: `/inventory/stock-lots/analytics`

### Stock count + monitoring pages

- list: `/inventory/stock-count-sessions`
- create: `/inventory/stock-count-sessions/new` (location searchable select + optional product multi-select)
- detail/reconcile: `/inventory/stock-count-sessions/view/:id`
- monitoring: `/inventory/monitoring`
- reorder suggestions: `/inventory/reorder-suggestions`
- request line acknowledge: `/inventory/stock-requests/acknowledge/:requestId/:lineId`
- transfer receive acknowledge: `/inventory/stock-transfers/receive/:id`

## Quantity Conversion Behavior

Utilities:

- `src/shared/inventory/unit-conversion.ts`
- `src/shared/inventory/quantity-display.ts`

Behavior:

- form inputs can be entered in selected unit
- conversion to base unit happens before API submit
- table/detail rendering formats base quantity into best unit breakdown

## Permissions and Path Access

Updated in:

- `src/shared/permissions/constants.ts`
- `src/shared/permissions/path-access.ts`
- `src/components/sidebar/navigation.tsx`

New permission keys added for:

- stock request workflow (`read/list/get/create/submit/approve/reject/fulfill`)
- dashboard summary read
- stock maintenance (`read/list/get/create/resolve`)

## Key Files Added

### New pages/components

- `src/features/inventory/stock/pages/inventory-overview-page.tsx`
- `src/features/inventory/stock/pages/stock-requests-list-page.tsx`
- `src/features/inventory/stock/pages/stock-requests-create-page.tsx`
- `src/features/inventory/stock/pages/stock-request-detail-page.tsx`
- `src/features/inventory/stock/pages/stock-request-fulfill-page.tsx`
- `src/features/inventory/stock/pages/stock-maintenance-list-page.tsx`
- `src/features/inventory/stock/pages/stock-maintenance-create-page.tsx`
- `src/features/inventory/stock/pages/stock-maintenance-detail-page.tsx`
- `src/features/inventory/stock/components/stock-request-columns.tsx`
- `src/features/inventory/stock/components/stock-requests-table.tsx`
- `src/features/inventory/stock/components/stock-request-form.tsx`
- `src/features/inventory/stock/components/stock-maintenance-columns.tsx`
- `src/features/inventory/stock/components/stock-maintenance-table.tsx`
- `src/features/inventory/stock/components/stock-maintenance-form.tsx`
- `src/features/inventory/stock/components/stock-maintenance-resolve-form.tsx`

### New route files

- `src/pages/(private)/(configurations)/inventory/stock-requests/...`
- `src/pages/(private)/(configurations)/inventory/stock-maintenance/...`

## Operational Notes

1. Apply DB migrations up to `0035_inventory_lot_fefo_engine`.
2. Ensure RBAC roles include newly added permission keys.
3. Verify existing roles that can manage requests now include auto-fulfill and maintenance keys if required.
4. Dashboard and maintenance modules rely on location and product master quality (hierarchy and recoverability).

## Known Constraints

- Runtime verification (type-check/tests/migrations) could not be executed in this environment because `node`/`bunx` are unavailable.
- Existing repository has unrelated in-flight changes in other modules; this document scopes only inventory-related implementation.

## Major Modules (1-6) Implementation Status

Implemented backend + UI foundations for six major inventory blocks:

1. Approval policy engine

- Tables: `inventory_approval_policies`, `inventory_approval_requests`
- APIs: list/create policy, submit/list/decide/escalate requests
- UI pages: `/inventory/approval-policies`, `/inventory/approval-policies/new`, `/inventory/approval-requests`

2. Valuation + finance integration

- Tables: `inventory_valuation_snapshots`, `inventory_financial_postings`
- APIs: valuation summary, recompute snapshots, sync missing financial postings
- UI page: `/inventory/valuation`

3. Planning engine

- Tables: `inventory_replenishment_proposals`, `inventory_replenishment_proposal_lines`
- APIs: generate/list/get/decide replenishment proposals
- UI pages: `/inventory/replenishment-proposals`, `/inventory/replenishment-proposals/new`, `/inventory/replenishment-proposals/view/:id`

4. Physical operations layer

- Tables: `inventory_tasks`, `inventory_task_scans`
- APIs: list/get/create tasks, update task status, scan task
- UI pages: `/inventory/tasks`, `/inventory/tasks/new`, `/inventory/tasks/view/:id`

5. Audit/compliance hardening

- Table: `inventory_event_journal`
- APIs: list event journal, post manual correction
- UI pages: `/inventory/audit/journal`, `/inventory/audit/corrections/new`

6. Enterprise reporting pack

- API: enterprise KPI pack (movements, service level, aging)
- UI page: `/inventory/reports/enterprise-kpis`

All pages are independent routes (no create+datatable consolidation on one page).

## Page behaviour (ERP layout, 2026-12-08)

Inventory lists and the detail pages below use the shared templates ([PAGE_LAYOUTS.md](PAGE_LAYOUTS.md)) and tables ([DATATABLE.md](DATATABLE.md)). Endpoints, request bodies, permissions and stock rules are unchanged.

| Screen                                                                                                  | Behaviour now                                                                                                                                                                                                                                      | Before                                            |
| ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Categories, products, locations, stock levels, movements, transfers, adjustments, maintenance, requests | Shared server tables with a filter bar. Grouped cells: Product (name, SKU, category, unit), Location (name, type, branch, parent), Item (product, location), Movement (from, to), Quantity (requested, fulfilled, remaining). Search waits 300 ms. | Legacy table; 3 s search delay                    |
| Stock lot detail, lot traceability                                                                      | Detail template: lot number in the title, product and location below it, status badge, On hand / Reserved / Received / Expiry figures, movements or procurement links as a table. In-page error with Retry.                                        | Text block and hand-built table; errors not shown |
| Lot analytics                                                                                           | Report template. Near-expiry window (7–180 days) and FEFO lookback (30–365 days) are pickers; defaults 30 and 90. FEFO issues show product and location names.                                                                                     | Number inputs; product and location ids           |
| Reservation detail                                                                                      | Status badge, Requested / Reserved / Issued / Short figures, allocations table                                                                                                                                                                     | Text block                                        |
| Count session detail                                                                                    | Status badge; Submit and Approve in the header (same enable rules); lines table with editable count and reason while Draft. Product and location show names.                                                                                       | Ids shown                                         |
| Stock level detail                                                                                      | Available and the three pending figures as summary cards; recent movements as a table                                                                                                                                                              | Text block                                        |
| Request detail and issue                                                                                | Request lines as a table. Quantities grouped (Requested, Fulfilled, Remaining, Acknowledged); issue view adds Available and This issue. Same Fulfill / Auto Fulfill / Acknowledge buttons and permission.                                          | Hand-built tables                                 |
| Reorder suggestions                                                                                     | List template with a Location filter; suggestions and policy rules as tables with grouped Item, Quantity, Scope and Levels                                                                                                                         | Three cards                                       |
| Approval policies, consumption history, allocation candidates                                           | Shared tables                                                                                                                                                                                                                                      | Hand-built tables                                 |

Forms and workflow screens (same fields, validation, calls, toasts and redirects; 2026-12-08):

| Screen                                                                                                                                         | Behaviour now                                                                                                                                                                                                                                                  | Before                                                                                              |
| ---------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Create and edit: categories, locations, products, stock movements, adjustments, requests, maintenance, lots, count sessions, allocation policy | Form template with a fixed bottom bar: Cancel (back to the list) and the submit button with the same label and saving text. Edit pages show a loading skeleton, then an in-page error with Retry when the record cannot be loaded or the id is invalid.        | Card with buttons under the fields; separate load-error and skeleton components; lots had no Cancel |
| Stock transfer create                                                                                                                          | Header with the "create a stock request instead" notice and the same link                                                                                                                                                                                      | Card                                                                                                |
| Transfer dispatch / fulfil and receive                                                                                                         | Form template. Transfer details (product, from, to, quantities) in a read-only section above the form; Receive / Acknowledge stays in the header. Receive shows the pending-dispatch warning with the same link.                                               | Cards                                                                                               |
| Request issue, request detail, acknowledge queue detail                                                                                        | Detail template: status badge, request fields in a grid (type, locations, dates, notes; detail adds approval and rejection), request lines table. Same Fulfill / Auto Fulfill / Acknowledge buttons, issue dialog and Submit issue. In-page error with Retry.  | Text block; separate load-error page                                                                |
| Fulfil line, acknowledge line                                                                                                                  | Form template: line quantities in a read-only section, allocation candidates and the same fields below, Fulfill / Acknowledge Receipt in the bottom bar (Fulfill stays disabled for the same reasons). Cancel goes to the request's issue or acknowledge page. | Cards; Cancel on fulfil went one step back in history                                               |
| Maintenance detail                                                                                                                             | Detail template: status badge, Recorded / Returned / Disposed / Open figures, fields grid, Resolve form while Open                                                                                                                                             | Text block                                                                                          |
| Allocation policy, reservation exceptions                                                                                                      | Detail template with figures and fields; Edit policy in the header                                                                                                                                                                                             | Cards                                                                                               |
| Monitoring                                                                                                                                     | Detail template: the eight figures as a summary strip, Lot Analytics and Run Daily Job in the header, in-page error with Retry                                                                                                                                 | Bordered boxes; errors not shown                                                                    |
| Consume stock                                                                                                                                  | List template: "Record consumption" section (Available shown under the title, button in the section header) above the history table                                                                                                                            | Card                                                                                                |

Not changed on purpose: the request form's line editor stays an inline editable grid.

## Forms on the shared form builder (2026-12-10)

These inventory forms now use the shared form builder ([FORMS.md](FORMS.md)): `useEntityForm` with the existing Zod schema, `FormFields`, `FormErrorBanner`, the app-wide unsaved-changes guard, and `FormActions` in the fixed bar (through `InventoryFormPage`). Each form keeps its route, permission, endpoint, request body, success and error toasts, and where it goes after saving. Logic sits in a feature hook (`use-<form>-form.ts`); field lists, defaults and the body mapping sit in `utils/<form>-form.ts`.

| Form (route)                                                                                                                                                                                                             | What changed for users                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Product category create / edit (`/inventory/categories/new`, `/edit/:id`)                                                                                                                                                | Required mark on Name. A field is checked when you leave it (before: only on Save). A failed save also shows the server message in a banner above the fields (the toast stays). Leaving with unsaved edits asks first.                                                                                                                                                                                                |
| Inventory location create / edit (`/inventory/locations/new`, `/edit/:id`)                                                                                                                                               | As categories. Branch (create only), Location Type and Parent Location are the shared select; Branch and Parent have a search box. The parent list still waits for a branch on create and never lists the location itself on edit.                                                                                                                                                                                    |
| Inventory product create / edit (`/inventory/products/new`, `/edit/:id`)                                                                                                                                                 | As categories. Category, Unit of measure and Recoverable are the shared select. SKU is still create-only. The unit conversion rows stay a repeatable block in the same form (the builder has no ARRAY field yet); their errors (duplicate unit or factor, factor 2 or more, divisible chain) now show under the rows. Rows using the base unit are still removed when the base unit changes.                          |
| Stock movement create (`/inventory/stock-movements/new`)                                                                                                                                                                 | As categories. Product and Location have a search box; Quantity Unit lists the product's units and resets to the base unit when the product changes. The body still sends the base quantity.                                                                                                                                                                                                                          |
| Stock adjustment create (`/inventory/stock-adjustments/new`)                                                                                                                                                             | As stock movements; the quantity change keeps its sign.                                                                                                                                                                                                                                                                                                                                                               |
| Stock maintenance create (`/inventory/stock-maintenance/new`)                                                                                                                                                            | As stock movements. The quantity error now shows under the field (before it was not shown).                                                                                                                                                                                                                                                                                                                           |
| Stock maintenance resolve (detail page)                                                                                                                                                                                  | Same fields and Resolve button inside the detail card, now with inline errors and the server banner.                                                                                                                                                                                                                                                                                                                  |
| Stock transfer dispatch (`/inventory/stock-transfers/edit/:id`)                                                                                                                                                          | Status select and fulfil quantity on the builder; the transfer facts above the fields are unchanged.                                                                                                                                                                                                                                                                                                                  |
| Stock lot create (`/inventory/stock-lots/new`)                                                                                                                                                                           | Product, location, batch and quantity checks now show under the fields instead of as toasts, with the same messages. Expiry is the shared date picker and is still sent as UTC midnight. After saving it still opens the lot.                                                                                                                                                                                         |
| Count session create (`/inventory/stock-count-sessions/new`)                                                                                                                                                             | "Location is required" shows under Location instead of a toast. The product scope is the same multi-select (in a `custom` field). Location search matches the location name only (before it also matched the type label).                                                                                                                                                                                             |
| Allocation policy edit (`/inventory/stock-allocation-policy/edit`)                                                                                                                                                       | Each field has a label; Max source locations is a number field (1 to 10, blank allowed) with the same limits.                                                                                                                                                                                                                                                                                                         |
| Inventory correction, approval policy, task and replenishment proposal create (`/inventory/audit/corrections/new`, `/inventory/approval-policies/new`, `/inventory/tasks/new`, `/inventory/replenishment-proposals/new`) | Moved from an inline card to the fixed bottom bar. A failed save now shows an error toast and the banner (before the error was not handled). Product, location and other IDs are still typed as text, as before.                                                                                                                                                                                                      |
| Task scan (task detail page)                                                                                                                                                                                             | Same scan code field and button, with inline "Required" and the server banner.                                                                                                                                                                                                                                                                                                                                        |
| Stock request create (`/inventory/stock-requests/new`)                                                                                                                                                                   | Request type, the two locations, notes and request mode are on the builder; Requester location is required with "Required" under it. Location choices still follow the request type and your branch, a single choice is still picked for you, and a choice that drops out is cleared. Location search matches the name only (before it also matched the branch id). The line table is unchanged (no ARRAY field yet). |
| Transfer receive (`/inventory/stock-transfers/receive/:id`)                                                                                                                                                              | Mode, partial quantity and unit, damaged and missing (each with its unit beside it) and notes are on the builder. The summary still updates as you type. The quantity checks before saving (nothing pending, nothing received, more than pending, damaged + missing over received, nothing accepted) are still toasts with the same text. Damaged and missing format errors now show under the field.                 |
| Request line acknowledge (`/inventory/stock-requests/acknowledge/:requestId/:lineId`)                                                                                                                                    | As transfer receive, with the request wording. Damaged and missing are still added to the notes as a "Variance: ..." line.                                                                                                                                                                                                                                                                                            |
| Request line fulfil (`/inventory/stock-requests/fulfill/:requestId/:lineId`)                                                                                                                                             | Quantity, unit and notes on the builder. "Quantity exceeds available source stock for this request line." still shows under the quantity and keeps Fulfill disabled.                                                                                                                                                                                                                                                  |

The Cancel button is disabled while saving (before it stayed enabled).

QA (create and edit, each form):

1. Categories: open New category, press Create category with Name empty and see "Required" under Name; enter a name and save; see "Product category created successfully" and the list. Edit it, change the description, Save changes, and see the update toast. Type in the form and click a sidebar link: "Leave without saving?" appears.
2. Locations: on New, Parent Location stays loading-disabled until a branch is chosen; save without a branch and see "Required" under Branch. Choose "No parent" and save: the location has no parent. Edit: Branch is not shown and the location itself is not in the Parent list.
3. Products: New without SKU or Name shows "Required" under each. Add a unit row with factor 1 and see "Must be greater than 1"; add Box 5 and Carton 12 and see "Conversion factors must form a divisible chain". Change the base unit to the unit of a row: that row disappears. Save a valid product; edit it and see the rows (without the factor-1 base row) and no SKU field.
4. With the API returning a validation error, the field named in the error shows its message and the banner shows the server message.
5. Stock movement, adjustment, maintenance and lot: pick a product with a Box (12) conversion, choose Box and quantity 2, save, and check the record shows 24 base units (adjustment: -3 Box saves -36). Change the product: Quantity Unit returns to its base unit.
6. Maintenance detail: resolve with letters in Quantity disposed and see "Must be a non-negative whole number"; resolve with valid numbers and see the record resolved.
7. Transfer dispatch: change the status and fulfil quantity, save, and land on the transfer list.
8. Stock lot: save empty and see "Please select a product", "Please select a location", "Required" and "Please enter a valid quantity" under the fields; pick an expiry date and save; the lot page opens with the same date.
9. Count session: save without a location and see "Location is required"; scope two products and save; the session lists only those products.
10. Allocation policy: open edit, see the saved values, set Max source locations to 11 and see "Must be at most 10"; save 4 and see "Allocation policy saved".
11. Correction, approval policy, task, replenishment proposal: save empty and see "Required" under the required fields; save valid values and land on the same page as before. Task detail: scan with an empty code and see "Required".
12. Stock request create: as a head-office user switch Request type to Intra branch and see the location lists change and an invalid choice cleared. Save without a requester location and see "Required". Add a line of 3 Box (12 pieces each), choose Save as draft, save, and see the request saved as a draft with 36 pieces.
13. Transfer receive: with nothing pending, save and see "No fulfilled quantity pending receipt acknowledgement". Choose Partial receipt, enter 2 Box with 3 damaged and 1 missing pieces, and see the summary show accepted 20 pieces; save and land on the dispatch page. Enter 1.5 as damaged and see "Must be a non-negative whole number".
14. Request line acknowledge: the same steps; the saved notes end with the "Variance: damaged ..., missing ..." line. Over-pending shows "Received quantity exceeds pending acknowledgement quantity".
15. Request line fulfil: enter more than the max fulfillable and see the warning under the quantity with Fulfill disabled; enter a valid amount, save, and return to the issue page.

Search on the stock lot, count session and reservation lists (server `search`, 300 ms after typing; see [API.md](API.md#supply-chain-list-search)): lots match batch number, supplier batch number, product name or SKU and location name, and combine with the location-type tabs; count sessions match session number, notes and location name; reservations match notes, product name or SKU and requester location name. Product and location names are looked up only inside the user's company.

QA:

1. Open a lot, its traceability and lot analytics; change the analytics pickers and see the figures reload. Stop the backend and see Retry.
2. Count session in Draft: change a count without a reason when it differs from system and see the same error; Match System saves the system quantity. Submitted sessions show inputs disabled.
3. Request detail: Fulfill and Auto Fulfill appear only for lines with a remaining quantity and only with the fulfil permission.
4. Reorder suggestions: filter by location; Reset returns to all locations. Saving a policy reloads both tables.
5. Each create form: submit empty and see the same validation; Cancel returns to the list. Edit a category, location or product with a wrong id in the URL and see the error with Retry.
6. Request issue: set issue quantities, Submit issue, and see the same toasts. Fulfil a line above the available quantity: Fulfill stays disabled with the same message.
7. Acknowledge a line partially with damaged and missing quantities; the summary and saved notes match the previous behaviour.
8. Monitoring: Run Daily Job shows the same toast and reloads the figures.
9. Stock lots: search a batch number, then a product SKU, then a location name, on each location-type tab; the list and the page count narrow. Count sessions: search a session number and a location name. Reservations: search a product name and a requester location. Reset clears the search; another company's records never appear.
