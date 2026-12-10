# Client Applications

## Runtime Clients

Vipex has three user-facing clients sharing the same server domain rules.

| Client  | Technology                                | Primary use                                                                      |
| ------- | ----------------------------------------- | -------------------------------------------------------------------------------- |
| Web     | React web application                     | Full operational, administrative, financial, and reporting workspace.            |
| Desktop | Electron shell around the web application | Windows operations with native printing and managed updates.                     |
| Mobile  | Bare React Native CLI application         | Cashier, receiver, rider, parcel creation, reports, scanning, and communication. |

The API is mounted under `/v1`. The server, not a client, is the authority for permissions, tenant scope, validation, pricing, payments, and status transitions.

Mobile and Electron desktop sign-in use approved device registrations only when the company's
`device_verification` module is enabled; browser sign-in is unchanged. See
[Native Device Registration](DEVICE_REGISTRATION.md) for the native credential,
approval, revocation, migration, and rollout limits.
On desktop, token renewal in an already verified session keeps the workspace visible. A temporary
policy-check outage hides the protected workspace and preserves open work. The app rechecks
automatically and shows **Retry** for an immediate check. Confirmed invalid sessions and denied
devices require a new sign-in. Web and desktop API calls share one refresh in flight.

## Web Application

The web client contains the complete sidebar workspace and feature modules. It uses shared authentication, module and permission gates, responsive layouts, browser printing, and the in-app help system.

Pages are thin route wrappers. Feature UI, hooks, services, types, and dialogs live in their domain feature folders according to `AGENTS.md`.

Screen tables share `src/components/ui/table-content.css`, loaded by the application stylesheet.
Shared DataTables and plain HTML tables wrap long cell/header text at a maximum content width of
24rem, including unbroken words and nested text previously using single-line or line-clamp styles.
Rows expand instead of clipping content. Narrower location columns retain their existing widths.
This applies across web and Electron modules; it does not change data, APIs, validation, or access.
Controls keep their own labels, colspan loading/empty rows keep their full width, calendar day
grids are excluded, and the rules apply only to screen media so print templates retain their layout.

QA: follow the same long parcel description across booking, transit, receiving, call outcomes,
pickup/cashier, delivery and search. Check long names/notes in other modules and plain inventory
tables at narrow and wide widths, including unbroken text, nested truncation, badges, actions,
empty/loading rows, numeric alignment, calendar navigation and print preview. Mobile descriptions
use native text wrapping; Super Search descriptions and Queue Management values have no line cap.

The web and Electron routers use `src/routes/generated.tsx`, generated from the page wrappers
under `src/pages`. Adding a page or sidebar link requires regenerating this router; an outdated
router produces **404 · Not Found** even when the page source exists. `bun run dev:web` now
generates routes before starting Vite and watches page additions/removals while it runs.
`bun run build:web` generates routes before bundling. The same behavior applies when running
the `dev` and `build` scripts directly in `apps/web`. Route generation failure stops startup or
the build. The generated file remains ignored by Git; do not edit it manually.

After adding pages, run `bun run routes:generate` before route tests. The client registration
test `tests/utils/client-page-routes.spec.ts` checks that shelf pickup reassignment and all four
storage clearance pages resolve through React Router inside the protected layout, including
reassignment links with booking searches. Manual QA: navigate from the sidebar, open each new
URL directly, and refresh it. Existing deployed bundles require rebuilding and deployment to
include new pages; local generation does not update an already deployed application.

Production HTML and SPA fallback responses use `no-store/no-cache`; content-hashed files under
`/assets/` use a one-year immutable cache. If navigation hits the short deployment interval and a
lazy import reports **Failed to fetch dynamically imported module**, both the global handler and the
React Router error boundary show an **Updating application** recovery view and schedule a
cache-busted reload after 1.5 seconds. Recovery is limited to three automatic attempts per browser
session. After that limit, automatic refreshing stops and the recovery view keeps a manual Reload
action available; stale assets never appear as a generic 500 page.

A missing `/assets/` file returns a non-cacheable 404 instead of the SPA HTML fallback. This keeps
module failures explicit and prevents an HTML response from masquerading as JavaScript.

For production diagnosis, capture the exact asset URL from **Technical details** or browser DevTools
Network, check its status and content type, compare the current `x-app-build` meta value in
`index.html`, and review the web-server access log for that path and timestamp. This browser-side
chunk error will not necessarily produce an API exception or database log.

## Desktop Application

The Electron shell adds capabilities unavailable or inconsistent in a browser:

- Native printer discovery and printer routing.
- Separate sticker and A5/report print jobs.
- Copy-count options for native sticker jobs.
- Windows packaging and auto-update support.
- An application-server update stream backed by private release storage.
- In-app screen and window previews for call screen sharing (`window.api.screenShare`; requires a
  desktop release that includes it, otherwise the operating system's picker is used). See
  [Calls](COMMUNICATION_SUITE_SPEC.md#calls).

### Close confirmation

Closing the main window or quitting the app (window close button, Alt+F4, Cmd+Q, the Quit menu)
asks **Close ViPex?** with **Close** and **Cancel**:

- The main process (`apps/desktop/src/close-confirmation.ts`) holds the close and sends
  `app-close:requested`. The page answers through `window.api.appClose` (`onRequest`, `respond`),
  and `DesktopCloseGuard` (`src/features/app-shell/desktop-close`) shows the dialog.
- The text names what would be lost: "end your call" while a call is open, and "discard your unsaved
  changes" while any form is unsaved (the [leave guard](FORMS.md#unsaved-changes-leave-guard)
  registry). With neither, it says ViPex will close; Close then uses the default button style.
- **Close** closes the window, or quits if a quit started it. A form's `beforeunload` guard cannot
  cancel that close. **Cancel** or Escape keeps the app open.
- If the page shows no dialog within 2 seconds (still loading, the load-error page, a crashed or
  hung page, or a deployed web build without the bridge), a native **Close ViPex?** box asks instead.
- Installing a downloaded update (the update prompt or the in-app Install button) closes without
  asking.
- Browsers are not affected; a browser tab only gets the unsaved-changes prompt.

Desktop-specific failures must be surfaced to the web UI through the preload bridge. The renderer must not receive unrestricted Node or filesystem access.

Printer routing selects the device for a document class. Sticker copy quantity is user-selected and has no application-defined maximum; see [Parcel Printing](PARCEL_PRINTING.md).

## Mobile Application

The mobile client is a bare React Native 0.83 application with React Navigation, native keychain storage, camera/scanning support, real-time communication, and native Android/iOS projects.

**React version (shared with web):** `react-native` and the shared `src/` code are hoisted to the root `node_modules`, so the root `react`/`react-dom` version must equal the mobile pin (currently 19.2.0, exact). A mismatch puts two copies of React in the mobile bundle and fails at runtime, which typecheck does not catch. `scripts/react-version-alignment.test.ts` enforces this. Upgrade React only together with a React Native release that ships that React version.

Current feature areas include:

- Authentication and dashboard.
- Parcel creation, including sender-paid flows.
- Parcel receiving and receiver-cashier workflows.
- Mobile reporting.
- Rider assignment, current deliveries, history, change requests, and real-time updates.
- Communication and calls.
- Super search.
- Self-service draft completion.
- Call-center follow-up and doorstep address collection.
- Receiving discrepancies with camera photo evidence.
- Supervisor delivery-change review.
- Customer lookup and limited contact editing.
- Private in-app APK updates on Android.

Mobile feature availability remains permission-, module-, assignment-, company-, and branch-scoped.

See [Mobile Permission Parity and Feature Roadmap](MOBILE_PERMISSION_PARITY_AND_ROADMAP.md) for the current guard matrix and the prioritized desktop capabilities suitable for mobile.
See [Mobile Frontline Workflows](MOBILE_FRONTLINE_WORKFLOWS.md) for the implemented workflows, validation, failure recovery, and QA scenarios.

## Shared Behavior

All clients must align on:

- Authentication and session revocation.
- Permission and module-denial behavior.
- Company and branch isolation.
- Parcel, payment, OTP, and reconciliation validation.
- Idempotency and duplicate-submit protection.
- Date, currency, booking-code, tracking-code, and status presentation.
- Error messages that preserve completed work and describe recovery.

Client-specific layout or native integration may differ, but business outcomes must not.

## Application Updates

Desktop and mobile use private update pipelines managed by the application. Release clients must reject local API hosts and consume only approved update feeds. Update metadata, binaries, version checks, download progress, verification, and installation failures should be observable without exposing storage credentials.

Desktop update feeds are public to installed clients but reveal only the release artifacts required for updating. Administrative release operations remain protected.

## Offline and Network Failure

- Do not claim success until the server confirms a domain mutation.
- Preserve safe form state when a request fails.
- Retrying must not duplicate parcel creation, payment, completion, or transfer acknowledgement.
- Real-time disconnection must fall back to an explicit refresh or polling path where required.
- Shared web and Electron DataTables show the loading skeleton only when they have no rows. During
  a background refresh, rows already shown stay visible and a small **Updating…** badge appears in
  the table corner, with `aria-busy` set. Screens that keep previous rows during a page change
  show the badge over the old page until the new one arrives. Screens that clear rows for new
  arguments still show the skeleton.
- Parcel searches with more than 1,000 matches show the total as **1,000+** and the pager as
  **Page x of y+** on web and Electron (shared DataTable pagination, Receiver Cashier awaiting
  pickup notice, Shelf Pickup Reassignment and Delivery Reversal). The server sets
  `meta.totalRecordsIsLowerBound`; current mobile builds ignore it and show 1,000 as the total.
- Live signature lists keep their records through failed background refreshes. On web, Electron
  and mobile, the receiver signature list, receiver handover dialog and mobile multiple-parcel
  signature list show a refresh error only when nothing has loaded or after three consecutive
  failures. Retries back off from 3 to 6, 12, 24 and then 30 seconds. The web multiple-parcel list
  keeps its 4-second poll and shows an error only when it has no rows.
- QA: open Receiver Cashier with records, then block the API for one or two refreshes. Records
  stay visible without a **Retrying…** message. Keep it blocked for three refreshes and verify
  the message appears, then restore the API and verify that it clears. Automated:
  `tests/utils/refresh-backoff.spec.ts` and `tests/utils/datatable-refresh-loading.spec.tsx`.
- Update download failure must not prevent use of the currently installed compatible version unless the release is explicitly mandatory.

## Release Verification

- Web typecheck, tests, production build, responsive smoke test, and browser print test.
- During a web deployment, keep an old tab open and navigate to an unloaded route. Confirm a failed
  lazy chunk shows **Updating application** and performs a cache-busted reload into the current build
  instead of showing a 500 page. Simulate repeated failures and confirm automatic reloads stop after
  the third attempt.
- Confirm HTML is served with `no-store/no-cache` and hashed `/assets/` files with
  `max-age=31536000, immutable`.
- Desktop packaging, preload isolation, native printer routing, parallel print, copy count, and update test.
- Desktop close confirmation: close with nothing open (plain message), with an unsaved form (names the changes), during a call (names the call), Cancel keeps the app open, Cmd+Q / Alt+F4 ask too, and an update install restarts without asking.
- Mobile typecheck, Android and iOS native builds, camera permissions, keychain, deep links, updates, and core workflow smoke tests.
- Cross-client authorization and domain-result parity.

Detailed client documents:

- [Mobile implementation](MOBILE_APP_IMPLEMENTATION.md)
- [Mobile QA smoke checklist](MOBILE_QA_SMOKE_CHECKLIST.md)
- [Electron shell implementation](ELECTRON_SHELL_IMPLEMENTATION.md)
- [Private app update pipeline](PRIVATE_APP_UPDATE_PIPELINE.md)
