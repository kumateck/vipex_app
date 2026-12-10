# Fleet & Transport Module

## Scope

Fleet v1 is implemented as a company-enabled module (`fleet_transport`) with separated screens for:

- list pages
- create pages
- approvals pages

This separation is enforced in UI routes and backend permissions.

## Module Gate

- Module code: `fleet_transport`
- Backend guard: `requireModuleEnabled('fleet_transport')`
- Route mapping for frontend module gate:
  - `src/shared/company-modules/route-modules.ts`

If `fleet_transport` is disabled for a company:

- `/fleet-transport/*` routes are blocked in private layout
- fleet sidebar entries are hidden
- `/v1/fleet-transport/*` endpoints are blocked

## Backend Endpoints

Base: `/v1/fleet-transport`

### Vehicles

- `GET /vehicles`
- `POST /vehicles`
- `PATCH /vehicles/:id`

### Fuel Logs

- `GET /fuel-logs`
- `POST /fuel-logs`
- `POST /fuel-logs/:id/approve`
- `POST /fuel-logs/:id/reject`

Backend files:

- `src/server/features/fleet-transport/routes.ts`
- `src/server/features/fleet-transport/controller.ts`
- `src/server/features/fleet-transport/service.ts`
- `src/server/features/fleet-transport/repository.ts`

## Data Model

Tables:

- `fleet_vehicles`
- `fleet_fuel_logs`

Schema file:

- `src/db/schemas/fleet-transport.ts`

## UI Routes (Separated)

- `/fleet-transport` (home launcher)
- `/fleet-transport/vehicles` (vehicles list)
- `/fleet-transport/vehicles/new` (vehicle create)
- `/fleet-transport/fuel-logs` (fuel log list)
- `/fleet-transport/fuel-logs/new` (fuel log create)
- `/fleet-transport/fuel-logs/approvals` (fuel approvals only)

Frontend files:

- `src/features/fleet-transport/api/fleet-transport.api.ts`
- `src/features/fleet-transport/pages/fleet-transport-home-page.tsx`
- `src/features/fleet-transport/pages/fleet-vehicles-list-page.tsx`
- `src/features/fleet-transport/pages/fleet-vehicles-create-page.tsx`
- `src/features/fleet-transport/pages/fleet-fuel-logs-list-page.tsx`
- `src/features/fleet-transport/pages/fleet-fuel-logs-create-page.tsx`
- `src/features/fleet-transport/pages/fleet-fuel-logs-approvals-page.tsx`

## Permissions

Fleet actions are role-gated with dedicated keys:

- `CanReadFleetTransport`
- `CanCreateFleetVehicles`
- `CanUpdateFleetVehicles`
- `CanCreateFleetFuelLogs`
- `CanApproveFleetFuelLogs`

Mapped routes are listed in:

- `docs/ROUTE_PERMISSION_MATRIX.md`

## Notes

- Vehicle edit/deactivate is done from vehicles list page via `PATCH /vehicles/:id`.
- Fuel approvals are intentionally separate and intended for approver roles only.

## Page behaviour (ERP layout, 2026-12-08)

Every fleet screen now uses the shared page templates ([PAGE_LAYOUTS.md](PAGE_LAYOUTS.md)) and tables ([DATATABLE.md](DATATABLE.md)): lists on `ListPage`, records on `DetailPage`, create/edit screens on `FormPage` with a fixed Cancel/Save bar (`FleetFormShell`). Endpoints, request bodies, permissions and validation messages are unchanged except where noted.

| Area                                                                                                                                                                                     | Behaviour now                                                                                                                                                                                                    | Before                                                      |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| All lists and dashboards                                                                                                                                                                 | Shared tables with paging, sorting, column menus and empty states. Related values are grouped in one cell (for example Vehicle: plate, model, fuel, ownership). A failed load shows an in-page error with Retry. | Card lists or hand-built tables; a failed load only toasted |
| Refresh buttons                                                                                                                                                                          | Removed. Lists reload when a filter changes; Retry appears on errors.                                                                                                                                            | Manual Refresh on most dashboards                           |
| Window, SLA and limit inputs (maintenance KPI, compliance dashboard and ops, fuel analytics, reliability trends, load audit, part movements, exception queue, driver compliance horizon) | Fixed choices in a picker (for example 7, 14, 30, 60, 90, 180, 365 days; limits up to 500). Defaults unchanged.                                                                                                  | Free number inputs (any value, including invalid ones)      |
| Search                                                                                                                                                                                   | Waits 300 ms after typing                                                                                                                                                                                        | 3 s on some lists                                           |
| Fuel log approvals                                                                                                                                                                       | Reject opens the shared reason dialog; the reason is still required                                                                                                                                              | Inline reason box on every row                              |
| Driver compliance                                                                                                                                                                        | Alerts are a paged table                                                                                                                                                                                         | Top 8 alerts only                                           |
| Procurement traceability                                                                                                                                                                 | Branch picker                                                                                                                                                                                                    | Branch id typed as text                                     |
| Trip detail                                                                                                                                                                              | Tabs: Overview, Crew, Check events, Live                                                                                                                                                                         | One long page                                               |
| Trip telemetry                                                                                                                                                                           | An empty latitude or longitude is rejected                                                                                                                                                                       | Sent as 0                                                   |
| Vehicle documents                                                                                                                                                                        | Each document shows a Status line (expired / due in N days)                                                                                                                                                      | Expiry date only                                            |
| Dispatch check-in / check-out                                                                                                                                                            | One shared form; recent events of that kind are a table under the form                                                                                                                                           | Two copies of the page; events as cards                     |
| Compliance escalation policy                                                                                                                                                             | Back link to Transport home, Cancel, in-page error with Retry                                                                                                                                                    | No back link; load errors not shown                         |

Forms keep their own validation and toasts; the shell only moves Save and Cancel into the fixed bar (Save is disabled while saving, and on edit pages until the record has loaded).
