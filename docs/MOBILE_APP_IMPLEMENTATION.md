# Mobile App Implementation

Last audited: 2026-08-27

## Runtime

The mobile workspace is `apps/mobile`. It is a bare React Native CLI application, not an Expo managed application.

Current foundation:

- React Native 0.83 and React 19.
- React Navigation for stacks and tabs. Signed-in screens: a native stack (`AppStack`) holding the bottom tabs (Home, Chats, Search, Work, Me) with work screens pushed on top. There is no side drawer.
- API calls: `src/lib/api.ts` is the shared client (request helper, sign-in, token refresh). Each feature's endpoints live in that feature's `services/` folder (for example `features/parcels/services/parcels-api.ts`); the API base URL and health probes are in `lib/api-base-url.ts` and `lib/api-diagnostics.ts`.
- Screens are built from `src/components/ui/v2` (`Screen`, `Card`, `PageHeader`, `Button`, `TextField`, `SelectField`, `Notice`, and others). The older kits are no longer used by loaded screens.
- Native Android and iOS projects checked into the repository.
- Native keychain storage for sensitive session material.
- Vision Camera for scanning workflows.
- LiveKit for voice channels and direct and group calls.
- Reanimated, gesture handler, safe-area, and native screens for interaction and navigation.
- `react-native-config` for build-time environment values.

The application starts in `apps/mobile/index.js`, registers `src/app`, and uses the native project build systems.

`index.js` also imports `@livekit/react-native` and calls `registerGlobals()` before the app loads, so `livekit-client` finds WebRTC and `TextDecoder` on Hermes. LiveKit is imported statically: in development Metro cannot serve split (`import()`) bundles for packages hoisted to the workspace root `node_modules`. `metro.config.js` adds `mjs` to `sourceExts` because `livekit-client`'s package exports point at its `.mjs` build. Calls are owned by `CallProvider` (`src/features/communication/calls/`), mounted in the provider tree so a call survives navigation; behaviour is in `docs/COMMUNICATION_SUITE_SPEC.md` → Mobile app → Calls.

`index.js` also registers `notifee.onBackgroundEvent` (call notification Decline works without the app running) and Notifee's foreground service runner before the app starts. The incoming call notification, the ongoing-call service and their Android channels (`incoming-calls`, `ongoing-calls`) are in `src/features/communication/calls/services/call-notifications.ts`; behaviour is in `docs/COMMUNICATION_SUITE_SPEC.md` → Mobile app → Calls → Background ringing.

## Current Feature Areas

### Authentication and Profile

- Login, forgot password, reset password, invitation password setup, and password change.
- Secure session persistence and refresh.
- Start-up session check (2026-12-07): when the app opens with a saved session it checks `GET /v1/auth/devices/access` (refreshing the token if needed). It signs out only if the server rejects the session or the device (401, 403, or a revoked, expired or invalid token). No signal, a timeout or a server error keeps the saved session, so the app opens offline. Before this change any failure signed the person out. Rule: `src/lib/session-errors.ts`.
- Start-up session rule and token refresh (2026-12-07): `withAuth` waits until the start-up check has finished, so every request made right after start-up uses the session that check saved (including a token it refreshed), never the stale one from storage. The server rotates a refresh token on every `POST /v1/auth/refresh` and answers 401 "Token revoked" to a second use of the same token. The app therefore refreshes at most once per refresh token: requests that get 401 while a refresh is running share it, and a request whose 401 comes back after the refresh finished is given the newest session (remembered in memory for 60 seconds, cleared on sign-out) instead of sending the used token again. Each request then retries once with the refreshed access token. A branch switch always sends its own refresh. If saving the refreshed session to secure storage fails during start-up, the app keeps the new pair in memory and logs a warning. Rule and tests: `src/lib/session-refresh.ts`, `src/lib/session-refresh.test.ts`.
  - Known limit: if a refresh reaches the server but its answer never reaches the app (timeout or dropped connection), the saved refresh token is already used up and the next refresh gets "Token revoked", which signs the person out. Fixing that needs a server-side grace window for a just-rotated token.
  - QA: leave the app closed until the access token expires, cold-start it with `adb logcat | grep ReactNativeJS` running, and confirm several requests get 401, `POST /auth/refresh` is sent once, the requests are retried with 200, and no "Token revoked" appears.
- The signed-in user's id is `session.user.id` from the login response (`src/lib/session-user.ts`); `sub` exists only inside the access token.
- Permission-, module-, company-, branch-, cashier-, and rider-aware navigation.

Current permission behavior and planned desktop-to-mobile capability work are maintained in [Mobile Permission Parity and Feature Roadmap](MOBILE_PERMISSION_PARITY_AND_ROADMAP.md).

### Dashboard and Cashier

- Standard, cashier, and rider dashboard states.
- Cashier active-session summary.
- Open and close cashier-session dialogs.
- Cashier sales and to-be-paid reporting.

### Parcels and Receiving

- Parcel creation and customer lookup.
- Sender-paid parcel plans.
- Queue management and ticket details.
- Parcel search and super search.
- Super Search **Edit parcel details** changes parcel details and the recorded receiver name,
  with permission/branch checks and an atomic save. This editor has no telephone field. See
  [Mobile Super Search editing](PARCEL_DETAILS.md#mobile-super-search-editing).
- Consignment list, scan-based receiving session, completeness checklist, and exception closeout.
- Waiting for Pickup: scan/search settled parcels, verify collection OTP by SMS or available
  WhatsApp, record receiver cards and capture the collector’s handwritten signature. Receiver
  payment collection is separate roadmap work. See [Mobile Office Pickup](MOBILE_OFFICE_PICKUP.md).
- Self-service draft claim and pay-now completion.
- Call-center receiver follow-up and doorstep address/fee collection.
- Receiving discrepancy capture with linked camera photo evidence.
- Supervisor review of rider address and delivery-fee changes.
- Permission-controlled customer lookup and limited contact editing.

The implemented validation, failure behavior, and QA cases are documented in [Mobile Frontline Workflows](MOBILE_FRONTLINE_WORKFLOWS.md).

### Rider Operations

- Assigned and current deliveries.
- Delivery history.
- Customer collection fields and signature capture.
- At handover, the assigned rider can add a missing second receiver or select an existing one.
  Changing the selection clears the signature. Cashiers can replace the saved contact in the
  web/desktop Delivery Cashier queue.
- Delivery change requests.
- Real-time assignment and delivery updates.

### Communication

- Chats, channels, groups, requests, threads, mentions, and presence.
- LiveKit voice-channel participation, and direct and group calls (start, ring, answer, decline, call screen, minimise).
- Real-time synchronization with deduplication and reconnect behavior.

### Updates

- Private Android APK version check, download, progress, and install flow.
- Release endpoints are served through the application update API.
- Release builds reject local API endpoints.

## API and Domain Reuse

Mobile uses the same `/v1` server APIs as web and desktop. It must not reproduce pricing, authorization, OTP, payment, or parcel-transition authority locally.

Core groups include:

- `/auth`
- `/shipments`
- `/payments`
- `/cashiers` and `/shifts`
- `/pickup-queues`
- `/deliveries`
- `/communication`
- `/reports`
- `/mobile-updates`
- `/self-service`
- `/customers`
- `/uploads`

Every request derives company and user scope from the authenticated session. Client-provided filters can only narrow an already-authorized result.

Mobile navigation, destination screens, background loads, and mutations use the exact permission keys defined for the corresponding desktop capability. Screen access never implies action access. Company-module capabilities still require a client-bootstrap enhancement for complete proactive parity; the server module gates remain authoritative.

## Navigation and Architecture

New work follows the feature structure under `apps/mobile/src/features/<domain>/<feature>/`, separating components, dialogs, hooks, services, types, and utilities. Screen files are wrappers around feature components.

Import aliases:

- `@mobile/*` resolves only to `apps/mobile/src/*`.
- `@/*` resolves to `apps/mobile/src/*` first, then to the root `src/*`. That is how mobile reuses
  pure shared helpers such as `@/shared/shipments/parcel-information-edit`.
- TypeScript (`apps/mobile/tsconfig.json` `paths`) and Metro (`resolveRequest` in
  `apps/mobile/metro.config.js`) must keep the same order. If they differ, the code typechecks but
  fails at runtime with "Unable to resolve module".
- Only import root modules that have no web-only or server-only dependencies.

Older route-compatible files under `apps/mobile/app` may remain during migration, but the active native entry point is `src/app`; the presence of those files does not make this an Expo managed app.

## Build and Run

From the repository root:

- `bun run mobile:start`
- `bun run mobile:android`
- `bun run mobile:ios`

From `apps/mobile`:

- `bun run start`
- `bun run android`
- `bun run ios`
- `bun run typecheck`
- `bun run lint`

Android uses Gradle and iOS uses Xcode/CocoaPods. Release environment configuration is loaded through the native build configuration and `react-native-config`.
Android library buildscript dependencies use the root Android Gradle Plugin version, including
legacy vector-icons configuration, so native builds do not resolve a separate obsolete plugin.

### Local Android Demo APK

Build a standalone demo APK from `apps/mobile/android`:

```sh
ENVFILE=.env.demo ./gradlew assembleRelease --no-daemon
```

`apps/mobile/.env.demo` selects `https://testing.app.vipexparcel.com` for the API
and `wss://testing.app.vipexparcel.com/v1/communication/ws` for communication.
The API client adds `/v1` automatically. The override applies only to this build;
the default release configuration remains `.env.production`. Keep `APP_VERSION`
in the demo environment aligned with `versionName` in `android/app/build.gradle`.

The output is `apps/mobile/android/app/build/outputs/apk/release/app-release.apk`.
It includes the JavaScript bundle and uses the existing internal debug signing key.
It can run without Metro; Android 7.0 (API 24) or later is required.
This local build does not publish an update or install the APK on a device.

Demo validation scenarios:

- Verify the generated release `BuildConfig` contains the testing API and WebSocket URLs.
- Verify the APK signature and package/version metadata before sharing it.
- On a device with Metro stopped, register and approve the installation on the testing
  environment, sign in, load a permitted parcel workflow, and check communication reconnects.
- With the testing server unreachable, confirm the app reports a connection failure;
  pending or revoked installations must remain blocked by the existing device approval flow.

## Update Behavior

The current update mechanism is a private native APK pipeline, not Expo OTA Updates.

1. The app checks the mobile-update endpoint for a newer compatible Android release.
2. It shows release and version information.
3. The user downloads the APK with visible progress.
4. Native installation is requested after download and verification.
5. Failure leaves the installed version usable and offers retry.

iOS distribution uses the approved iOS release process; an Android APK update must not be presented on iOS.

## Security and Reliability

- Keep tokens in native keychain storage, not plain async storage or logs.
- Request camera, microphone, and install permissions only when required.
- Treat scan content and deep-link parameters as untrusted.
- Prevent duplicate mutations during reconnect or user retry.
- Revalidate permission and assignment changes after refresh or relogin.
- Do not bundle production secrets into the client.

## QA Baseline

- Authentication, refresh, logout, revoked session, and password changes.
- Permission and module combinations across standard, cashier, and rider accounts.
- Parcel create, sender payment, queue, receiving, OTP, and exception flows.
- Self-service completion, call-center follow-up, photo discrepancies, delivery-change review, and customer contact maintenance.
- Rider assignment, signature, collection, change request, and real-time reconnect.
- Communication messaging, mentions, calls, and reconnect.
- Android APK update available, current, failed download, cancelled install, and retry.
- Android and iOS native build and device smoke tests.

See [Mobile QA Smoke Checklist](MOBILE_QA_SMOKE_CHECKLIST.md) and [Client Applications](CLIENT_APPLICATIONS.md).

Cashier Sales Report reached from a shift now separates Delivery Cashier **Delivery fees received**
and **To Be Paid received**. Both use posted payment components in the selected report scope;
**Outstanding To Be Paid** remains the unpaid sending-parcel balance. See
[Cashier payments and shifts](CASHIER_PAYMENTS_AND_SHIFTS.md#delivery-cashier-received-summary).
