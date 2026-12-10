# IT Support Tickets

Staff raise IT problems as tickets; the IT team assigns, updates and comments on them. Web and
desktop; the mobile app has no IT support screens.

## Routes and permissions

| Route                     | Page                                           | Permission                  |
| ------------------------- | ---------------------------------------------- | --------------------------- |
| `/it-support/tickets`     | Ticket list with filters and the Update dialog | `CanReadItSupportTickets`   |
| `/it-support/tickets/new` | Create ticket form                             | `CanCreateItSupportTickets` |
| `/it-support/tickets/:id` | Ticket detail, timeline and comments           | `CanReadItSupportTickets`   |

- Updating a ticket (status, priority, assignee, branch, location, note) needs
  `CanUpdateItSupportTickets`. Reopening a closed ticket also needs `CanReopenItSupportTickets`;
  without it a closed ticket can only stay closed.
- Comments can be added by users with `CanUpdateItSupportTickets` or by the assignee.

## API

Under `/v1/it-support/tickets` (`src/server/features/it-support/tickets/routes.ts`):

- `GET /` with optional `status`, `priority`, `assignedToUserId`, `branchId`, `locationId`
  (returns every matching ticket; no paging)
- `POST /` subject (required), description, priority, category, branch, location, attachments as
  data URLs
- `GET /:id`, `GET /:id/events`
- `PATCH /:id` status, priority, assignee, branch, location, note
- `POST /:id/notes`

## Business rules

- Statuses: open, in progress, pending user, resolved, closed. Allowed moves: open → any other;
  in progress → pending user, resolved, closed; pending user → in progress, resolved, closed;
  resolved → in progress, pending user, closed; closed → open (reopen permission only).
- Priorities: low, medium (default), high, urgent. Categories: general (default), hardware,
  software, network, account, printer.
- Up to 10 attachments per new ticket.

## Page behaviour (ERP layout, 2026-12-08)

- **List**: shared list page (title, description, Refresh and Create ticket in the header) and the
  shared client table, 20 rows per page with header sorting. Columns: Ticket (subject linking to
  the detail, two-line description) · Status (Status badge, Priority, Category) · Assignment
  (Assigned to, Branch, Location) · Attachments · Created · Actions (Open details, Update ticket).
  Filters (Status, Priority, Assignee, Branch, Location) are sent to the server as before;
  changing Branch clears Location; Reset clears all filters. A failed load shows the error in the
  table with Retry.
- **New ticket**: form page with sections Issue (subject, priority, category, description), Where
  (branch, location; locations follow the branch) and Attachments, and a fixed action bar with
  Clear, Cancel and Create ticket (disabled until a subject is entered). Same request and toasts.
- **Detail**: detail page with the status badge next to the subject, key figures (Priority,
  Category, Assigned to), a details card (description, branch, location, created, updated,
  attachments with sizes) and the timeline with the comment box. A failed load shows the error
  with Retry instead of "Loading…" forever.

Code: `src/features/it-support` (`hooks/use-it-support-tickets-list.ts`,
`hooks/use-it-support-ticket-edits.ts`, `hooks/use-it-support-ticket-columns.tsx`,
`hooks/use-it-support-ticket-create.ts`, `hooks/use-it-support-ticket-detail.ts`,
`utils/ticket-format.ts`).

## QA

1. List: each filter narrows the list; choosing a branch limits the Location filter; Reset clears
   them. Sorting by Ticket, Status or Created reorders the rows.
2. Update ticket from the row menu: allowed statuses follow the rules above; a closed ticket offers
   only Closed without the reopen permission. Saving shows "Ticket updated".
3. New ticket: Create is disabled with an empty subject; with a subject, attachments and a branch,
   the ticket is created and the list opens. Changing the branch clears the location.
4. Detail: the assignee or a manager can add a comment; others see "Comments can be added by
   assigned personnel." With the API stopped, the page shows the error and Retry.
