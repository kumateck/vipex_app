# Procurement Module

## Scope

Procurement v1 is implemented as a company-enabled module (`procurement`) with separated screens for:

- list pages
- create pages
- approvals pages

This separation is enforced in UI routes and backend permissions.

## Module Gate

- Module code: `procurement`
- Backend guard: `requireModuleEnabled('procurement')`
- Route mapping for frontend module gate:
  - `src/shared/company-modules/route-modules.ts`

If `procurement` is disabled for a company:

- `/procurement/*` routes are blocked in private layout
- procurement sidebar entries are hidden
- `/v1/procurement/*` endpoints are blocked

## Backend Endpoints

Base: `/v1/procurement`

### Suppliers

- `GET /suppliers`
- `POST /suppliers`
- `PATCH /suppliers/:id`

### Purchase requests

- `GET /purchase-requests`
- `POST /purchase-requests`
- `POST /purchase-requests/:id/approve`
- `POST /purchase-requests/:id/reject`

Backend files:

- `src/server/features/procurement/routes.ts`
- `src/server/features/procurement/controller.ts`
- `src/server/features/procurement/service.ts`
- `src/server/features/procurement/repository.ts`

## Data Model

Tables:

- `procurement_suppliers`
- `procurement_purchase_requests`

Schema file:

- `src/db/schemas/procurement.ts`

## UI Routes (Separated)

- `/procurement` (home launcher)
- `/procurement/suppliers` (supplier list)
- `/procurement/suppliers/new` (supplier create)
- `/procurement/suppliers/edit/:id` (supplier edit)
- `/procurement/fleet-policies/new`, `/procurement/fleet-policies/edit/:id` (fleet policy rule create and edit)
- `/procurement/supplier-quotes/new` (supplier quote create)
- `/procurement/purchase-requests` (request list)
- `/procurement/purchase-requests/new` (request create)
- `/procurement/purchase-requests/approvals` (approvals only)

Frontend files:

- `src/features/procurement/api/procurement.api.ts`
- `src/features/procurement/pages/procurement-home-page.tsx`
- `src/features/procurement/pages/procurement-suppliers-list-page.tsx`
- `src/features/procurement/pages/procurement-suppliers-create-page.tsx`
- `src/features/procurement/pages/procurement-requests-list-page.tsx`
- `src/features/procurement/pages/procurement-requests-create-page.tsx`
- `src/features/procurement/pages/procurement-requests-approvals-page.tsx`

## Permissions

Procurement actions are role-gated with dedicated keys:

- `CanReadProcurement`
- `CanCreateProcurementSuppliers`
- `CanUpdateProcurementSuppliers`
- `CanCreateProcurementPurchaseRequests`
- `CanApproveProcurementPurchaseRequests`

Mapped routes are listed in:

- `docs/ROUTE_PERMISSION_MATRIX.md`

## Forms

Supplier create/edit, fleet policy rule create/edit and supplier quote create are built with the shared form builder ([FORMS.md](FORMS.md)). Their request bodies are unchanged. Client-side validation mirrors the API rules:

- **Supplier:** name required; telephone empty or exactly 10 digits (digits only, max 10 typed).
- **Fleet policy:** replenish multiplier 1–5 (API: `t.Number({ minimum: 1, maximum: 5 })`). Branch ID only on create (blank = global rule). Status (`isActive`) only on edit, as an "Active rule" checkbox. Create always sends `isActive: true`.
- **Supplier quote:** approved demand (status 4, first 200) and supplier required. Quantity ≥ 1. Unit cost ≥ 0, entered and sent in **pesewas** (`unitCostPsw`).

Errors appear under each field. A failed save shows the server message in a banner above the form and as a toast. Leaving a form with unsaved changes asks for confirmation. Files: `utils/{supplier-form,fleet-policy-form,supplier-quote-form}.ts`, `hooks/use-{supplier,fleet-policy,supplier-quote}-form.ts`, `components/procurement-{supplier,fleet-policy}-form/`.

## Notes

- Supplier edit/deactivate is done from supplier list page via `PATCH /suppliers/:id`.
- Approvals page is intentionally separate and intended for approver roles only.

## Page behaviour (ERP layout, 2026-12-08)

Procurement lists use the shared tables ([DATATABLE.md](DATATABLE.md)) with related values grouped in one cell. Endpoints, permissions and approval rules are unchanged.

| List                      | Grouped columns                                              |
| ------------------------- | ------------------------------------------------------------ |
| Suppliers                 | Supplier (name, contact, telephone, email)                   |
| Demands, demand approvals | Item (name, code, quantity)                                  |
| Purchase requests         | Request (title, supplier, requested by); sorts by title      |
| Consolidations            | Movement (source root, target main store), Recorded (at, by) |
| Purchase orders           | Recorded (at, by)                                            |
| Goods receipts            | Recorded (at, received by)                                   |
| Supplier quotes           | Source (demand, supplier)                                    |

Search waits 300 ms after typing. Goods receipts search receipt number, note, PO number and supplier name; consolidations search number, note, source or target location and the consolidated demands' number or item (server `search`, see [API.md](API.md#supply-chain-list-search)).

Forms and other screens (same fields, validation, toasts and redirects as before):

| Screen                                                                        | Behaviour now                                                                                                                                                                                                                                                                      | Before                                                                                            |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Create purchase request, demand, consolidation, purchase order, goods receipt | Form template: title, back link, one section with the same fields, fixed bottom bar with Cancel and the submit button (same label). Enter in a single-line field submits. Cancel goes back to the list.                                                                            | Card with buttons under the fields; consolidation, purchase order and goods receipt had no Cancel |
| Fleet and inventory low-stock intake                                          | Form template. Fleet: "Manage policy rules" moves to the section header; Cancel and Create demands in the bottom bar. Inventory: Run intake in the bottom bar, new Cancel back to demands; it still stays on the page after a run and shows the scanned / created / deduped toast. | Card                                                                                              |
| Fleet policy rules                                                            | List template with a shared table: Scope, Preferred supplier, Demand rule (urgency, replenish multiplier), Status badge, Note, Edit. Load failure shows an in-page error with Retry. All rules load at once as before (no paging or search on the endpoint).                       | Stack of cards                                                                                    |
| Procurement home                                                              | Same links and permissions, grouped under Suppliers, Demands, Purchase requests, Quotes and orders, Receiving and policies                                                                                                                                                         | One row of buttons                                                                                |

QA:

1. Each create form: submit with missing ids and see the same error toast; a good submit shows the same success toast and opens the list. Cancel returns to the list without saving.
2. Inventory low-stock intake: run it twice and see the toast each time; the page stays open.
3. Fleet policy rules: Edit opens the rule; stop the backend and see Retry.
4. Procurement home: a user without create or approve permission sees only the list links.
