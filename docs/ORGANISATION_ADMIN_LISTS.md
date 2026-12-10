# Organisation admin lists

Current behaviour of the Branches, Locations, Warehouses, Users and Roles list pages (web and
desktop; the mobile app has no such screens). Routes and permissions are unchanged; see
`docs/ROUTE_PERMISSION_MATRIX.md`.

All five use the shared list page (`ListPage`: title, description, primary action) and the shared
tables from `@/shared/datatable`, with related fields grouped into labelled cells (`StackedCell`).
Each grouped column keeps the sort id of its first field, so server sorting sends the same field
names as before. Search waits 300 ms after typing stops.

| Page                                        | Table                                                            | Columns                                                                                                                                                      | Filters                                                                            |
| ------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| Branches (`/branches`)                      | Server, `GET` branches with `companyId`                          | Branch (Name, Code) · Type · Contact (Telephone, Email) · Address · Action                                                                                   | Search                                                                             |
| Locations (`/locations`)                    | Server, `companyId`                                              | Location (Name, Code, Booking prefix) · Branch (Name, Code) · Telephone · Services (Sending, Receiving) · Action                                             | Search                                                                             |
| Warehouses (`/warehouses`)                  | Client (first 20 from the API, as before), 10/20/50 per page     | Warehouse (Name, Description) · Branch · Status badge · Action (Edit, Delete)                                                                                | Search                                                                             |
| Users (`/users`, active, inactive, invites) | Server, scoped to the signed-in user's branch unless head office | User (Name, Email, Telephone) · Access (Role, Type, Cashier type) · Employee (Name, Staff no.; "Not linked") · Location (Branch, Location) · Status · Action | Search, Role, User type; the inactive page keeps its status select above the table |
| Roles (`/roles`)                            | Server, `companyId`                                              | Role · Permissions (count) · Dates (Created, Updated) · Action (head office only)                                                                            | Search                                                                             |

Code: list logic is in hooks (`use-branches-list`, `use-locations-list`, `use-warehouses-page`,
`use-users-list`, `use-roles-page`); column definitions stay in each feature's `*-columns` file.

Changes from the previous tables:

- Locations: Sending and Receiving are one Services column, sorted by `canSend`.
- Roles: the Dates column is new and not sortable.
- Warehouses: the table sits beside the form without a nested card.

QA:

1. Each page shows the columns above; empty values show `-` (Branch code "—", Booking prefix "Pending").
2. Search, page size and paging work; sorting Branch/Location/User/Role headers reorders server side.
3. Users: Role and User type filters narrow the list; Reset clears them and the search.
4. Row actions (Edit, Print QR, Set active/inactive, Resend invite, Link employee, Rename, Manage
   permissions, Delete) behave as before, with the same permission checks.

## User and branch forms

`/users/new`, `/users/edit/:id`, `/branches/new` and `/branches/edit/:id` use the shared form page:
title with a back link, sections in two columns on wide screens (one on phones), and a fixed action
bar with Cancel and Create/Save.

- Users: **Contact** (Full name, Email, Telephone, Status) and **Access** (Role, Branch, Location,
  User type, Cashier type for cashiers). Branch and location scoping, the "current value" fallbacks
  and the resets when branch or user type change are unchanged (`hooks/use-user-form.ts`,
  `hooks/use-user-form-options.ts`).
- Branches: **Branch details** (Name, Type, Telephone, Email, Address across both columns) and
  **Handover rules** (pickup OTP, receiver OTP, receiver cashier signature).
- Edit pages: while loading they show the header and a skeleton; a failed load shows the shared
  error with **Retry** (before: a message with "Back to list").

QA:

5. Create and edit a user and a branch; validation messages, saved values and the return to the
   list are as before. As a branch manager, Branch stays locked; as a location manager, Location
   stays locked.
6. Open `/users/edit/<unknown id>` with the API stopped: the error shows Retry.
