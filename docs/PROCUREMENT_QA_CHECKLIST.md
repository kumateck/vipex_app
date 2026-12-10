# Procurement QA Checklist

## Preconditions

1. `procurement` module is enabled for target company.
2. Test user has required role permissions:
   - `CanReadProcurement`
   - `CanCreateProcurementSuppliers`
   - `CanUpdateProcurementSuppliers`
   - `CanCreateProcurementPurchaseRequests`
   - `CanApproveProcurementPurchaseRequests` (approver user)
3. Backfill role permissions independently after migrations:
   - `bun run seed:permissions:system-admin`
   - confirms `System Admin` receives any missing permissions from `PermissionCatalog`

## Module Gate

1. Disable `procurement` in company modules.
2. Confirm:
   - `/procurement/*` pages are inaccessible.
   - procurement menu items are hidden.
   - `/v1/procurement/*` returns module-disabled error.
3. Re-enable `procurement` and verify access is restored.

## Suppliers

1. Go to `/procurement/suppliers`.
2. Create supplier via `/procurement/suppliers/new`.
3. Confirm new supplier appears in list.
4. Edit supplier from list action.
5. Deactivate supplier from list action.
6. Reactivate supplier from list action.
7. Verify search and pagination still work.

## Forms built with the shared form builder

Supplier create/edit (`/procurement/suppliers/new`, `/procurement/suppliers/edit/:id`):

1. Save with an empty name: "Supplier name is required" appears under the field; no request is sent.
2. Type letters in Telephone: they are dropped; more than 10 digits cannot be typed. Enter 5 digits and leave the field: "Telephone must be exactly 10 digits".
3. Save a valid supplier: toast "Supplier created", back on the list, the row shows trimmed values and blank fields as empty.
4. Open edit: the skeleton shows, then the saved values. Change a field and click the Suppliers back link: "Leave without saving?" appears. **Stay on form** keeps the edits; **Leave** goes to the list.
5. Open `/procurement/suppliers/edit/does-not-exist`: "Supplier not found." with Retry.
6. Make the API reject a save (for example stop the backend): the banner shows the message, a toast appears, the form keeps the values, and the next Save clears the banner.

Fleet policy rule (`/procurement/fleet-policies/new`, `/procurement/fleet-policies/edit/:id`):

1. Create: Branch ID is shown, Active is not. Leave Branch ID blank: the rule is global.
2. Enter multiplier 0 or 6: an inline error, no request. Clear it: "Enter a multiplier from 1 to 5".
3. Edit: Branch ID is hidden. Untick **Active rule** and save: the list shows the rule as inactive.
4. Preferred supplier has a search box; "No preferred supplier" saves as none.

Supplier quote (`/procurement/supplier-quotes/new`):

1. Save without demand or supplier: both show inline errors.
2. Demand list shows only approved demands (`DM-… - item`), with a search box.
3. Quantity 0 or negative unit cost: inline errors. Unit cost is in pesewas (12550 = GH₵ 125.50): check the quote total in the list.
4. Cancel returns to the quotes list.

## Purchase Requests

1. Go to `/procurement/purchase-requests`.
2. Create request via `/procurement/purchase-requests/new`.
3. Confirm request appears with `Submitted` status.
4. Filter by supplier and status.

## Approvals

1. Go to `/procurement/purchase-requests/approvals` as approver.
2. Approve one submitted request.
3. Reject another submitted request with reason.
4. Verify approved/rejected requests no longer appear in pending approvals.
5. Verify status updates on request list page.

## RBAC Guards

1. Remove `CanApproveProcurementPurchaseRequests` from a user role.
2. Confirm:
   - Approvals page link is hidden.
   - `/procurement/purchase-requests/approvals` is denied.
   - approve/reject API endpoints are forbidden.
3. Remove `CanUpdateProcurementSuppliers`.
4. Confirm edit/deactivate buttons are hidden and patch calls are forbidden.

## Grouped list columns (2026-12-08)

1. Suppliers, demands, purchase requests, consolidations, purchase orders, goods receipts and quotes: each grouped cell shows its labels, with "-" for empty values.
2. Sorting a grouped column sorts by its first value (for example purchase requests by title).
3. Typing in a search box filters after a short pause (300 ms) and returns to page 1.
4. Goods receipts: search by receipt number, by part of a PO number and by supplier name; each shows only matching receipts and the page count changes. A `%` or `_` in the box matches only those characters. Reset clears the search.
5. Consolidations: search by consolidation number, by a source or target location name and by an item name of a consolidated demand.
6. Signed in to another company, the same search does not return the first company's receipts or consolidations.
