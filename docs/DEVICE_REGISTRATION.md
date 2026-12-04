# Native Device Registration

## Current behavior

`device_verification` is an optional, company-scoped module, disabled until a head-office user
with `CanManageCompanyModules` enables it in Company Modules. When disabled, mobile and desktop
staff can sign in, refresh, and use authenticated APIs without a registered device; an existing
blocked or pending credential does not prevent a new sign-in. When enabled, the approval checks
below apply immediately. Browser sign-in is unchanged in either state.

### Pre-registration while the module is off

Devices can be registered and reviewed at any time; nothing takes effect until the module is
enabled. This lets a company register and approve every production device first, then enable
verification without interrupting operations:

- Registration, the Device Approvals page and the list/review API work whether the module is on
  or off. A pending, revoked or blocked registration never affects sign-in while it is off.
- While off, sign-in and refresh link the native session to the device only when the app sends a
  credential that is already **approved** for that account and client kind. An unknown,
  unapproved or mismatched credential is ignored, never rejected. Sessions linked this way keep
  working when the module is enabled; native sessions without a linked approved device must sign
  in again after enablement.
- While off, revoke, block and permanent denial only record the status. They do not end refresh
  sessions or close communication sockets; those cuts happen only while the module is enabled.
  A linked session whose device is no longer approved is rejected as soon as the module is on.

Signed-in users whose app has no stored device credential see a **register** icon in the header:
in the desktop app it sits beside the sidebar (panel) toggle; in the mobile app it sits left of
the dashboard menu button. Tapping it asks for the account password (email pre-filled, read-only)
and registers the device. The icon disappears once a credential is stored, whatever its status.

Only the mobile app (`kind = mobile`) and the Electron desktop app (`kind = desktop`) register;
ordinary browsers never do. Mobile shows an outlined **Register this device** button under
**Continue securely** on the sign-in card, enabled once email and password are entered, plus a
**Check approval status** link. After registering or checking, the card explains the status in
plain words (waiting for approval, approved, revoked, blocked or permanently denied). Electron
desktop presents the same register and status actions on its sign-in screen.
The staff member supplies their account email and password. The server verifies the account and
creates a pending device registration, then returns a one-time opaque credential. Android/iOS
store it in the OS keychain; Electron encrypts it with the OS secure-storage service in its
application-data directory. The server stores only its SHA-256 hash. No fingerprint, face,
biometric template, contact list, IMEI, advertising ID, or device serial is collected.

Registration records the account/company, client kind, device name/model when available,
operating system/version, app version when available, request user-agent/IP, request time,
reviewer, reason, and last sign-in or refresh time. Metadata is informational, not proof of
device identity. Users can check approval status before signing in.

**Platform Configuration → Device Approvals** (`/settings/devices`) is available whether the
module is on or off and lists only the current company. It requires the dedicated
`CanApproveRegisteredDevices` permission (Platform group, assigned in Manage Roles; no role
receives it automatically). As a temporary fallback, head-office users with `CanUpdateUsers` keep
access until administrators assign the new permission; the same rule
(`canApproveRegisteredDevices` in `src/shared/permissions/device-approval.ts`) is enforced by the
page and the list/review API. The old `/users/devices` URL redirects to `/settings/devices`.
The page opens on **Pending** and has Pending, Approved, Revoked & blocked, and All tabs with
counts; rows label each request **Mobile app** or **Desktop app** and wrap for narrow desktop
windows. Approval is done on web or the desktop app; the mobile app has no approval screen.
An approver cannot approve their own registration. Approval allows native sign-in while the module is enabled. Pending, revoked,
blocked, and permanently denied registrations cannot sign in while it is enabled.
An approved registration can be revoked or blocked. Revoked registrations can be approved again.
Unblocking a blocked registration returns it to **pending**, not approved. Permanent denial is
terminal for that registration. Revoke, block, and permanent denial require a reason.
Removing access revokes its refresh-token sessions; authenticated requests also recheck the
device, so existing access tokens stop working immediately while verification is enabled. A
native session is bound to its device credential for every authenticated request and refresh
while enabled. Token rotation only succeeds if
the previous token is still unrevoked, closing the concurrent revoke/refresh race. Ordinary
browser sign-in remains unchanged and does not register a device. User-account deactivation is
separate from device blocking.

On mobile startup, a saved session is restored only after authenticated policy/access checking;
an offline check fails closed. The Electron shell checks the same access policy before showing
an authenticated page and again every minute, when focused, and when connectivity returns. If its access token has expired,
the desktop client performs one shared refresh and retries the policy check with the new token.
Normal web/desktop API requests share that refresh operation, so simultaneous 401 responses use
one token rotation. A routine token rotation for the same signed-in session and branch keeps the
workspace visible during the new check. A confirmed invalid refresh session or denied device
clears the desktop login. A network failure, 10-second request timeout, 5xx response, or malformed
policy response hides authenticated content, preserves open work and shows a **Retry** action.
The app automatically retries after 3, 6, 12, 24 and up to 30 seconds, and restores the workspace
only after a successful check. At startup or after changing account or branch, a successful check
is required before the workspace opens. When enabled, communication WebSocket handshakes validate the device credential, and
local open sockets close when access is removed. Enabling the module closes local company sockets
so they reconnect under the new
policy. For multiple backend instances, cross-instance socket disconnection is not yet
coordinated; a remote socket closes on its next reconnect or server-side termination.
Desktop registration and status checks use the web origin actually loaded by the shell, including
when it falls back to a secondary configured origin. Cross-origin renderer requests permit the
three device headers in CORS preflight; native mobile requests do not use browser CORS. The
desktop header allow-list also covers matching `ws://`/`wss://` communication upgrades.

## Validation and failure cases

- Wrong registration credentials: 401. Non-active or companyless account: 403.
- Native sign-in without a credential, with a credential for another user/client kind, or with
  an unapproved status **while enabled**: 403. Invalid device credential on status check: 401.
- Existing native session without matching approved credential: 401 on authenticated requests;
  refresh is denied while enabled. Login and refresh never return tokens before approval when
  verification is enabled.
- `GET /v1/auth/devices/access` requires a valid access token and returns
  `{ "required": true | false }`. It succeeds without a device credential when the module is
  disabled; when enabled, the native session and credential are checked first. Invalid sessions
  receive 401. Native clients fail closed if this check fails.
- Desktop clients retry this check after a shared refresh on 401. A second 401 or a confirmed
  invalid refresh session ends access. A temporary connection/server failure hides protected
  content and preserves the session and open work for recovery after successful verification.
- List/review without `CanApproveRegisteredDevices` and without the head-office `CanUpdateUsers`
  fallback: 403 ("Registered device approval permission is required"). Cross-company or
  missing device: 404. Self-approval: 403. Invalid/stale status transition: 409. Missing reason
  for revoke/block/permanent denial: 400. Review/list routes work while the module is off.
- Secure storage unavailable on desktop: registration fails closed; no plaintext fallback.
- The device credential is not returned in list/review responses and must never be logged.

## Rollout and security boundary

Apply migration `0075_registered_devices.sql` **before** deploying the server and clients.
Publish the updated mobile and desktop binaries before enabling this module. Existing native
sessions issued while verification was off are not device-bound; enabling the module rejects
them and requires a new login after approval. An older app without the new
client header can still use the browser-style sign-in path. Revoke pre-rollout sessions during
the enforcement cutover and retire unsupported native versions. Recommended cutover: while the module is
off, have staff register each device (header icon or sign-in screen), approve them on Device
Approvals, let the apps sign in or refresh so sessions link to approved devices, then enable the
module. Keep a browser session with approval rights available for late registrations; browser sign-in does
not require device approval. The backend cannot establish
that a client is truly native merely from a user-agent or header; a modified client can claim
to be a browser. Physical-device prohibition across reinstall or copied credentials requires
platform attestation or managed-device controls, which are **not** implemented. Permanent denial
stops that registration, not every possible future installation of the same physical hardware;
future requests still require explicit approval. Do not describe this as biometric verification.

## QA scenarios

1. On both native clients, register with correct credentials; verify status is pending, no
   native login succeeds, and metadata appears only in the correct company queue.
2. Approve from a different user holding `CanApproveRegisteredDevices` (from any branch) and,
   separately, from a head-office `CanUpdateUsers` user (fallback); verify login and protected
   requests work. A branch user with only `CanUpdateUsers` must get 403 and the permission notice. Attempt self-approval and cross-company review; both must fail.
3. Revoke or block an active device and verify its next protected request and refresh fail
   without waiting for access-token expiry. Reapprove a revoked device; unblock a blocked one
   and verify it stays pending until approved.
4. Permanently deny a registration and verify approve/unblock fail. Attempt a new registration
   after deleting local credentials; it must still start pending, not gain automatic access.
5. Verify ordinary web-browser login remains available, and that another mobile/desktop
   installation cannot reuse a session without the matching device credential.
6. Test secure-store failure, invalid credentials, missing review reason, account deactivation,
   stale review concurrency, and logout/refresh. Confirm secrets never appear in logs or lists.
7. Configure a desktop fallback web origin, force the primary origin to fail, and verify device
   registration and status checks use the loaded fallback origin.
8. Race an active-device refresh against revocation; no newly rotated token may remain usable
   after revocation or become usable upon later reapproval.
9. From a cross-origin desktop development renderer, confirm the preflight allows the client,
   device-ID, and device-secret headers and the following authenticated request succeeds.
10. Connect the desktop communication socket, then revoke its registration. The handshake must
    carry the device credential and the local socket must close when access is removed.
11. Leave `device_verification` disabled. Verify mobile and desktop login, session restore,
    refresh, authenticated requests, and communication work without a device credential, even
    after an earlier registration was blocked. Enable it and verify those same native paths
    require an approved device; disable it again and verify new sign-ins proceed normally.
12. Enable the module while a native user has an unbound session. Protected requests and refresh
    must fail immediately, and local communication sockets must reconnect under the new policy.
13. Leave desktop idle beyond the access-token lifetime (8 hours by default), then focus it.
    Verify one token rotation, a successful policy retry, and no workspace reload. Repeat
    with simultaneous protected API 401 responses and an open parcel dialog.
14. While desktop is signed in, interrupt the network or return 503 from the policy or refresh
    endpoint. Verify protected content is hidden, Retry is available, and credentials remain.
    Restore connectivity and verify the app automatically returns to the same parcel dialog and
    draft. Repeat at startup, after switching branch, and with a revoked device or invalid refresh
    token. The new workspace must wait for verification, and confirmed denial must clear the login.
    Automated: `tests/utils/desktop-device-gate.spec.tsx`.
15. Confirm Device Approvals appears under Platform Configuration (not User Management), that
    `/users/devices` redirects to it, that tabs filter and count correctly, and that the mobile
    Register button stays disabled until email and password are entered.
16. With the module off, register mobile and desktop devices (login screen and header icon),
    approve some and block one; confirm nobody is signed out and sign-in still works for all.
    Sign in or let the app refresh, enable the module, and confirm approved linked sessions keep
    working, unlinked or blocked ones must re-register or sign in again, and the header icon is
    hidden on registered devices.
