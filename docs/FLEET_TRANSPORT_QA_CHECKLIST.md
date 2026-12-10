# Fleet & Transport QA Checklist

## Preconditions

1. `fleet_transport` module is enabled for target company.
2. Test user has required role permissions:
   - `CanReadFleetTransport`
   - `CanCreateFleetVehicles`
   - `CanUpdateFleetVehicles`
   - `CanCreateFleetFuelLogs`
   - `CanApproveFleetFuelLogs` (approver user)
3. Backfill role permissions independently after migrations:
   - `bun run seed:permissions:system-admin`

## Module Gate

1. Disable `fleet_transport` in company modules.
2. Confirm:
   - `/fleet-transport/*` pages are inaccessible.
   - fleet menu items are hidden.
   - `/v1/fleet-transport/*` returns module-disabled error.
3. Re-enable `fleet_transport` and verify access is restored.

## Vehicles

1. Go to `/fleet-transport/vehicles`.
2. Create vehicle via `/fleet-transport/vehicles/new`.
3. Confirm new vehicle appears in list.
4. Edit vehicle from list action.
5. Deactivate vehicle from list action.
6. Reactivate vehicle from list action.
7. Verify search and pagination still work.

## Fuel Logs

1. Go to `/fleet-transport/fuel-logs`.
2. Create fuel log via `/fleet-transport/fuel-logs/new`.
3. Confirm log appears with `Submitted` status.
4. Filter by vehicle and status.

## Approvals

1. Go to `/fleet-transport/fuel-logs/approvals` as approver.
2. Approve one submitted fuel log.
3. Reject another submitted fuel log with reason.
4. Verify approved/rejected logs no longer appear in pending approvals.
5. Verify status updates on fuel logs list page.

## RBAC Guards

1. Remove `CanApproveFleetFuelLogs` from a user role.
2. Confirm:
   - Fuel approvals page link is hidden.
   - `/fleet-transport/fuel-logs/approvals` is denied.
   - approve/reject API endpoints are forbidden.
3. Remove `CanUpdateFleetVehicles`.
4. Confirm edit/deactivate buttons are hidden and patch calls are forbidden.

## Pages on the ERP layout (2026-12-08)

1. Open each fleet list (vehicles, trips, fuel logs, work orders, rosters, route plans, documents, training, compliance): paging appears past 20 rows, grouped cells show their labels and "-" for empty values, and sorting by a grouped column sorts by its first value.
2. Stop the backend and open any fleet dashboard: an error with Retry shows instead of an empty page.
3. Maintenance KPI, compliance dashboard and fuel analytics: change the window or limit picker; the table reloads with the new value. No free-number inputs remain.
4. Fuel log approvals: Reject with an empty reason shows "required"; with a reason the log is rejected.
5. Trip detail: switch between Overview, Crew, Check events and Live. Record a telemetry point with an empty latitude: it is rejected with a message.
6. Dispatch check-in and check-out: record an event without odometer or location and see the same messages as before. After saving, the event appears in the table below and the fields clear.
7. Every create/edit page: Save and Cancel sit in the fixed bar; Cancel returns to the back link; required-field toasts are unchanged.
8. Compliance escalation policy: Save is disabled while the policy loads; a load failure shows Retry.
