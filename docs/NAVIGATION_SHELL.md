# Navigation and Application Shell (Current Implementation)

This document describes how signed-in pages are framed and how navigation is built on the
`feat/vipex-design-system-v2` modernization branch (Phase 1, backlog item B-13). See
`docs/modernization/MASTER_PLAN.md` for the programme.

## Layouts

Two layouts exist. The choice is the **Navigation layout** appearance setting
(`navigationLayout` in `vipex-appearance-storage`), stored per browser or desktop install,
not per user account.

| Layout              | Value       | Default | Description                                                                                                                 |
| ------------------- | ----------- | ------- | --------------------------------------------------------------------------------------------------------------------------- |
| Classic sidebar     | `classic`   | **Yes** | The existing shadcn inset sidebar (icon rail plus menu panel) and site header. Unchanged.                                   |
| Workspace (preview) | `workspace` | No      | ORYX-style shell: full-width header, icon rail, a bordered module panel, and a framed content area that scrolls on its own. |

`AuthenticatedLayout` (`src/components/layouts/auth.tsx`) chooses the layout. Switching it
on **Settings → Appearance → Navigation layout** takes effect immediately, with no reload.
Saved settings without the field default to `classic`, and an invalid value falls back to
`classic`.

Classic remains the default until operators have reviewed the Workspace layout (the
"operator muscle memory" risk in the master plan). The staged rollout flag in backlog B-70
replaces this per-browser opt-in later.

## Navigation data

The navigation tree is data in `src/shared/navigation/`:

- `routes/*.ts`: one file per domain section (Workspace, Operations, Fleet Transport,
  Commercial, Finance, Human Capital, Supply Chain, Governance, Insights, Technology), in
  display order through `routes/index.ts`. The Insights report menu is split across three
  `reports-*.ts` files.
- `report-availability.ts`: report menu entries whose page does not exist yet are hidden. Of the former coming-soon reports, only the Check-in/out redirect stays hidden (2026-12-10).
- `routes.ts`: merges sections that share a title into one group and exports `ROUTES`.
- `types.ts`: `Route`, `MenuItem`, `SubItem`.

`src/components/sidebar/navigation.tsx` (formerly 1,998 lines) now only re-exports this
module, so existing imports keep working.

**Parity:** before the split, the assembled `ROUTES` was serialised. After the split the
output was byte-identical. `src/shared/navigation/routes.test.ts` locks the group order, the static
page URLs (unique, in order) and the hidden-report rule. A deliberate navigation change
must update that test in the same change.

### Not generated from the permission catalogue

The modernization plan (decision D-2) proposed generating navigation from the permission
catalogue (`src/shared/permissions/ui-metadata*.ts`). That catalogue has no page URLs,
menu labels, icons or ordering. It describes permissions, not pages, so it cannot reproduce
today's menus. Navigation stays hand-maintained data, now split by domain. Adding route
metadata to the catalogue is a separate decision. It is recorded in the master plan.

## Icons by name

Navigation `icon` fields and `<Icon name="…" />` use `src/components/ui/icon-registry.ts`. That file is a list of the 61 lucide icons the app references by name. Only those are bundled, instead of the whole lucide library (the icon chunk went from 438 kB to 16 kB). TypeScript rejects a name that is not registered. To use a new icon by name, add it to the registry. Components can still import any icon directly from `lucide-react`.

## Who sees what

Both layouts use the same hook, `useNavigationGroups` (`src/features/shell`), so they show
identical entries:

1. The `/dashboard` entry is replaced with the user's primary-domain dashboard.
2. Entries are filtered by permission (`src/components/sidebar/sidebar-permissions.ts`:
   path-inferred permission first, then `permissionKey`; accounting setup accepts the
   legacy or the granular setup permissions).
3. Entries whose company module is disabled are removed. Accounting counts as enabled when
   the company uses accounting.
4. System administrators get **Maintenance Scripts** under Technology.
   Eligible cashiers see **Finance → Cashier Session Mgt → My Daily Sales** in both layouts.
   This personal link uses the [same access check as the header](CASHIER_PAYMENTS_AND_SHIFTS.md#my-daily-sales)
   and works without the Accounting module or an open shift. Switching accounts removes
   the link for users without cashier access.
5. Empty sections and groups are removed.
6. Internal Communication and Help Center move out of Workspace into their own rail entries
   (Chats, Help), which show the chat panel and the help table of contents. The chat panel's
   segments are Chats, Colleagues, Groups and Requests, plus a Call history link; there is no
   Channels segment.

The active rail group is the one the user picked while it still exists. Until the user picks
one, the panel stays on its group while that group holds the current page, and otherwise moves
to the group that holds it (chat and help by URL prefix), then the first group. So a group that
appears after the company modules load (Chats needs the internal communication module) still
opens on its own pages, for example when `/communication/chat/<id>` is opened directly or
reloaded. Picking Help also opens `/help`.

## Workspace layout behaviour

| Area         | Behaviour                                                                                                                                                                                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Header       | VipEx logo, panel toggle, current group title, device registration, then the same actions as the classic header (update indicator, theme, cashier session controls, profile).                                                                                                   |
| Rail         | 56 px; one button per group with a tooltip; `aria-pressed` marks the selected group.                                                                                                                                                                                            |
| Panel        | 296 px, bordered and rounded, with the group title. Sections that contain the current page start open; others start closed. Clicking a section opens or closes it and goes to its first page, as in the classic sidebar. The current page is marked with `aria-current="page"`. |
| Content      | `main#main-content` on the canvas colour, scrolling independently on both axes. `sticky` elements stick within it.                                                                                                                                                              |
| Toggle       | The header button or Ctrl/Cmd+B hides or shows the panel. The rail stays.                                                                                                                                                                                                       |
| Below 768 px | Rail and panel open together in a left sheet from the header button. Choosing a page closes it.                                                                                                                                                                                 |

Differences from Classic:

- Classic opens every section by default; Workspace opens only the active trail.
- Both layouts scroll the content area, not the window (see [Page scrolling](#page-scrolling)).
- Panel open state is not persisted across reloads, so it starts open.

## Leaving a form with unsaved changes

Navigating away from a form with unsaved edits (sidebar, rail, links, back or forward) asks
**Leave without saving?** with **Keep editing** and **Leave**. The guard is mounted once in the pathless root
route (`app-root` in `src/pages/index.tsx`, `NavigationLeaveGuard` from `src/shared/forms`). Rules, covered forms
and dialog behaviour: [Forms, unsaved changes](FORMS.md#unsaved-changes-leave-guard). On desktop,
closing the app asks **Close ViPex?**; see
[Client Applications](CLIENT_APPLICATIONS.md#close-confirmation).

## Source files

- `src/features/shell/`
  - `hooks/use-navigation-groups.ts`, `hooks/use-active-nav-group.ts`
  - `utils/build-nav-groups.ts`, `utils/nav-tree.ts`
  - `components/workspace-shell/`: `workspace-shell.tsx`, `workspace-header.tsx`,
    `icon-rail.tsx`, `module-panel.tsx`, `nav-tree.tsx`, `mobile-navigation.tsx`,
    `communication-panel-header.tsx` (also used by the classic sidebar)
- `src/components/sidebar/index.tsx`: classic sidebar, now using the shared hooks
- `src/components/layouts/auth.tsx`: layout switch
- `src/lib/utils.ts`: `cn()` treats `text-ui` as a font size, so it is not dropped next to
  a text colour class

## Clients

- **Web:** both layouts.
- **Desktop (Electron):** loads the web app, so it behaves the same; the setting is per install.
- **Native mobile app:** not affected.

No API, permission, route or print behaviour changed.

## QA scenarios

1. With no saved setting, signed-in pages use the Classic sidebar, unchanged.
2. Selecting **Workspace (preview)** on the Appearance page switches the layout immediately,
   and selecting **Classic sidebar** switches back.
3. For the same user, every rail group and top-level menu entry is identical in both layouts.
   Check this for a system administrator and for a restricted role such as a cashier.
4. Opening a nested page (for example Waiting for Pickup) opens its section in the Workspace
   panel and highlights the page; the header shows the group title.
5. The panel toggle and Ctrl/Cmd+B hide and show the panel; the content widens.
6. At phone width the header button opens the navigation sheet; choosing a page closes it.
7. The Chats and Help rail entries show the chat panel and the help contents. Reloading a
   conversation URL opens the Chats panel once the modules load.
8. Light and dark themes both render the rail, panel and content frame.
9. With unsaved edits in a form, choosing a rail or panel entry asks "Leave without saving?";
   **Keep editing** stays on the form and **Leave** opens the chosen page.

Automated: `src/shared/navigation/routes.test.ts`,
`src/features/shell/utils/build-nav-groups.test.ts`,
`src/features/shell/utils/nav-tree.test.ts`, `src/lib/cn.test.ts`,
`src/stores/appearance-normalize.test.ts`.

## Page scrolling

`html` and `body` never scroll (`apps/web/src/index.css`: `height: 100%; overflow: hidden`). Each
layout gives pages one scroll area, `ContentScroller` (`src/features/shell/components/content-scroller.tsx`),
as ORYX Live Desktop does with its `content-scroller`:

| Layout    | Frame                                                                                                                                      | Scroller                                                                           |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| Classic   | `SidebarInset` (the `<main>` landmark) is one screen tall (`h-svh`, `md:h-[calc(100svh-1rem)]` for its 8 px margin) with the header on top | `div#main-content` below the header                                                |
| Workspace | Header, rail and panel fill the window (`h-svh`)                                                                                           | `main#main-content`, the framed content area                                       |
| Public    | `src/pages/(public)/layout.tsx`                                                                                                            | The layout itself (`overflow-y-auto`); self-service booking keeps its own scroller |

Rules:

- The scroller scrolls on both axes, but `PageShell` never grows wider than it, so a wide table
  scrolls sideways inside its own card and the header, filters and paging stay on screen.
- `sticky` elements (table headers with `maxHeight`, the form action bar `sticky bottom-0`) stick
  within the scroller.
- Opening a different page puts the scroller back at the top. A search or hash change on the same
  page keeps the position.
- Pages must not add their own full-page scroller (the old `ScrollableWrapper`). A pane that needs
  its own scroll area (a chat thread, a dialog body) sets `min-h-0` and `overflow-y-auto` on that pane.

**Fixed 2026-12-10:** under the Classic layout, pages taller than the window could not scroll
(long tables, long forms, and the form action bar never reached the bottom). Before the redesign,
286 pages wrapped themselves in `ScrollableWrapper`, which sized each page to the window and gave
it its own scroller. The redesign moved most of them to `PageShell`, which relies on the layout,
but the Classic layout had no scroller while the window was locked. The last 29 pages that still
used `ScrollableWrapper` now rely on the layout too, and the component is removed.

Guards:

- `src/features/shell/components/content-scroller.test.tsx` checks the contract (window fixed,
  both layouts use `ContentScroller`, public pages scroll).
- `bun run lint:scrollable` (`scripts/enforce-scrollable-wrapper.ts`, part of `bun run lint`)
  fails on any use of `ScrollableWrapper` and on a pane with a fixed window height
  (`h-screen`, `h-[calc(100vh…)]`) and its own `overflow-y-auto`, except `sticky` side panes and
  the chat, call-room and self-service panes that need their own scroller.

QA:

1. Classic and Workspace, desktop and 375 px wide: open a list with 20 or more rows (In Transit
   (Outgoing)) and scroll with the wheel, trackpad, scroll bar and keyboard (click the page, then
   Page Down). The last row and the paging footer are reachable and the header stays in place.
2. Scroll down, open another page from the sidebar: it opens at the top.
3. A long create form (Create Customer): the Save bar stays at the bottom of the screen while the
   sections scroll under it.
4. A wide table at 375 px: the table scrolls sideways inside its card; the page does not.
5. Sign-in and password pages on a short screen scroll to their submit button.
