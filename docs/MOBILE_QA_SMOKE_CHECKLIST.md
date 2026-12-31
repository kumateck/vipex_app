# Mobile QA Smoke Checklist

Last updated: 2026-11-08

## My Daily Sales

- As a cashier with dashboard and session-read access, open **My Daily Sales** during
  a shift and after closing. Check today, a prior date and an empty day. Compare payment
  times, receipt IDs, credit, voids and method totals with the web report.
- Pull to refresh after another collection. Retry a failed load, switch accounts and verify
  the previous cashier’s rows never appear. The existing detailed shift report still requires
  its own permission and uses the shift opening date.

## Batch parcel handover

- Start **Hand over multiple parcels** on Desktop and verify the single batch OTP. Without
  pressing anything else, check the dialog shows "Waiting for one signature" and that the
  request appears on mobile within four seconds. **Sign here instead** must cancel it and show
  the local pad; **Request signature on mobile** must send it again. On Android and iOS, open
  Receiver Signatures and check
  that one request shows the entire selected list, including a match searched by its second
  parcel. Sign once, check the open Desktop dialog receives the preview, then confirm. Repeat
  in Waiting for Pickup and Receiver Cashier. Verify the capture operator and batch ID on
  every selected parcel and that a third unselected parcel remains available.
- Close and reopen the mobile screen before and after signing, retry a save, cancel/replace
  the desktop request while the mobile dialog is open, and expire the proof. Check that stale
  captures fail and completed, cancelled or expired requests leave the queue. Confirm that
  each workflow permission shows only its matching requests at the signed-in branch.

- On Android and iOS, open **Waiting for Pickup → Hand over multiple parcels**. Search a
  receiver with at least three settled parcels using their +233 number. Select two, send one
  OTP, verify it, sign once, and confirm. Verify both selected parcels and their queue tickets
  complete and the third parcel stays awaiting pickup.
- In **Operations Hub → Receiver Cashier**, repeat with parcels that have principal and storage
  amounts due. Verify the total and use an active cashier session to complete payment. Check
  the payment records and individual receipts on Desktop. Repeat on web and Desktop, including
  a Desktop Topaz capture.
- Try a wrong OTP, a blank signature, a changed selection, an expired OTP, and a parcel without
  today’s ticket at a queue-enabled branch. End a selected pickup ticket after OTP verification
  and verify all selected parcels retain their original status and payment records. Retry a
  completed batch and verify it records no duplicate payments.

## Waiting for Pickup

Run on Android in light/dark mode. These device scenarios are pending execution;
automated logic tests do not establish device or live provider success. See
[Mobile Office Pickup](MOBILE_OFFICE_PICKUP.md) for current behavior and API dependencies.

- With `CanCompleteOfficePickup`, tap **Waiting for Pickup** in the sidebar's **Operations**
  section and on the Operations Hub. Both must open the pickup screen. With parcel-read or
  queue permissions alone, both entries must be hidden and direct navigation must show the
  no-access screen. Check missing company/branch context.
- Load branch settings, then fail/retry the lookup. Do not allow handover using guessed
  disabled OTP settings. Verify helper-read denial reports details unavailable.
- With queues enabled, verify initial queued results, then search an unqueued parcel and
  confirm handover is blocked until a ticket exists. With queues disabled, require search.
  Confirm the active ticket number appears when enabled. Disable queues and refresh, then
  search for the same parcel and verify its queue number stays hidden.
  Leave an unserved ticket dated yesterday, then load Queue Management and Waiting for Pickup on
  the next day: yesterday's ticket must not appear or satisfy handover. Search the parcel, issue
  a new ticket, and verify the current-day number appears and handover requires that ticket.
  Leave Queue Management and Waiting for Pickup open through midnight Ghana time and verify old
  tickets clear and refresh to today's queue. Background and resume Android and verify both
  screens refresh. Open a prior-day parcel and verify its old code is hidden.
  Confirm status/company/destination scope and no principal/storage collection due.
- Search separately by booking code, tracking code, sender name/phone and receiver name/phone.
  Include secondary phone numbers and partial names, then verify the result shows both parties.
  Scan an actual parcel sticker with a current tracking URL, a bare code or a legacy `QR-`
  payload. Verify exact matching when another parcel has a similar code. Check unknown,
  ineligible and wrong-branch stickers, plus a booking with multiple parcels. Start a new
  search before an earlier one returns and verify the earlier result cannot replace it.
  Deny camera permission and use manual search.
  With more than 20 matches, narrow the search (there is no load-more control).
- Verify details-load failure/retry, existing parcel/queue picker assignment, active location
  staff choices and missing assigned location. Missing picker must block confirmation.
- Test no card, existing card and new card for each collector; invalid choices must make no
  writes. Test a linked second receiver and a new name/ten-digit phone; main collection
  retains a linked second receiver and clears second-card handover fields.
- Send/verify SMS to primary and secondary main-receiver numbers. With WhatsApp availability
  enabled/configured, select WhatsApp and verify delivery; unavailable/failed availability
  leaves SMS. Switching channel preserves a sent code; changing collector/phone clears it.
- Test wrong/incomplete/expired code, excessive attempts, provider failure, resend and
  consumed/expired verification token. No failed verification may complete delivery. OTP
  still targets the main receiver when the second receiver collects. Reopen with an active
  code and record the known first-send conflict/recovery limitation.
- With branch pickup OTP disabled, verify the warning and confirm that the collector must
  still sign. With OTP enabled, confirm that the main receiver’s verified token is required.
- Send a pickup OTP, close the parcel and open a different one. Return to the first parcel,
  check the phone/channel and countdown, and verify the original code without resending.
  Verify a newly sent code expires after 10 minutes and the expired code cannot confirm pickup.
- On Android and iOS, capture a finger signature for each collector. Try tapping without a
  stroke, clearing, cancelling and signing again. Change the collector or edit the new second
  receiver’s details after signing and verify confirmation is blocked until they sign again.
  Verify successful confirmation saves the signature under the correct receiver and records it
  in parcel history. An invalid signature or duplicate confirmation must leave the parcel,
  signature, queue and OTP in a consistent state. Change or remove a linked receiver from a
  second session after signing and confirm the original session must reopen and capture again.
- Fail new-card save, second-receiver resolution and final delivery independently. Later
  calls must stop; earlier saved cards/contacts may persist. After an ambiguous network
  failure, refresh/reopen before retrying to avoid duplicate writes. Check missing customer
  create/update permissions and the server's balance/reconciliation rejection messages.
- Confirm success shows Delivered by Office and removes the parcel from refreshed results;
  Request home delivery instead updates that status and closes the panel. Verify no
  receiver-payment or receipt-print action is offered by this screen.

## Self-service completion and stickers

- In a staging environment with new booking references enabled, retry the same regular booking
  after a simulated lost response while leaving the form open. Check that the same saved codes
  return and only one checkout reaches the parcel list.
- From Super Search, reprint a portrait parcel sticker. Verify the operator's name appears without
  a `Cashier:` prefix and the header still shows `DUPLICATE`, the issue time and the tracking QR.

- Open a claimed draft with contents filled. Parcel details must be blank and completion blocked
  until the officer enters operational details. Edit the customer contents without overwriting
  those details; open another draft and confirm the officer's form resets.
- Complete sender/receiver/split bookings. The completed panel must retain the saved booking and
  tracking codes and allow manual sticker printing with 1, 2 or 25 copies; reject blank, zero,
  fractional, negative and unsafe quantities. Verify destination, contacts, CS and officer details.
- Sender-only labels show PENDING rather than PAID. Receiver/split show the planned receiver due.
  Printing creates no payment and does not bypass the usual cashier processing.
- Cancel/fail native printing and retry without a second completion request. Fail usage logging
  and use Retry Print Log without another label. Fail destination loading and retry it in place.
  Verify physical 100 × 100 mm output with the branch’s Android/iOS print service and printer.
  Check the trim margins, full-width receiver panel, two enlarged phone numbers, and a full 255-character
  parcel description on two requested copies.

## Incoming receiver corrections

- In incoming receive-process, rename the receiver and save. The selected parcel and linked
  customer must show the corrected name after reload; another parcel for that customer retains
  its recorded name. Customer Management renames must preserve both parcel names.
- Change only the telephone after a Customer Management rename; neither the customer's newer
  name nor either recorded parcel name changes.
- Missing customer-update permission, invalid/duplicate phone, a changed receiver association,
  or a failed parcel write must leave the customer and parcel edit unsaved. Apply migration
  `0081` and deploy the new backend before testing the updated mobile build. See
  [Parcel Operations](PARCEL_OPERATIONS.md#correcting-a-receiver-from-a-parcel).

## Scope

- `apps/mobile` UX and permission guard behavior.
- Theme behavior (light/dark/system).
- Queue, Rider, Receive, Incoming Process, and frontline operations workflows.

## Pre-check

Before mobile sign-in, register the installation and obtain head-office approval. Confirm a
pending or revoked installation cannot use existing sessions. Full transition, cross-company,
and reinstall checks are in [Native Device Registration](DEVICE_REGISTRATION.md).

1. Login with a user that has all mobile-related permissions.
2. Login with a restricted user for each role path:
   - Queue-only user
   - Rider-only user
   - Receive-only user
   - Self-service read-only and completing users
   - Call-center call-only and address-collection users
   - Customer read-only and update users
3. Confirm API base is set to `https://testing.app.vipexparcel.com`.

## Appearance checks

1. Toggle appearance mode on home: `system`, `light`, `dark`.
2. Force OS dark mode and verify `system` tracks OS.
3. Confirm text contrast in:
   - Login password field
   - KPI cards
   - Empty state messages
   - Buttons and chip labels
4. VIPEX v2 colours (mobile rebuild): the accent is amber (deep amber `#BB4D00` in light mode, bright amber `#E17100` with dark text in dark mode), surfaces are neutral greys, and primary-coloured text stays readable in both modes on every screen, including screens not rebuilt yet.
5. Bottom tabs read Home, Chats, Search and Me. The selected tab shows a tinted pill and a filled icon. Chats shows the unread total (99+ above 99) and VoiceOver/TalkBack reads "Chats, N unread".

## App shell (Work and Me tabs)

1. Sign in as a cashier, a rider and a user with no work permissions. The Work tab shows only the
   entries each user may open, and is hidden for the user with none.
2. Open every Work entry; each screen opens with a back button that returns to Work.
3. Queue, Scan To Receive and Create Parcel show a back chevron instead of a menu icon.
4. Me shows name, email, user type, role, branch and location; the branch switch still works.
5. Change the appearance (System, Light, Dark) from Me.
6. Change password appears only with permission; Sign out asks before signing out.
7. Run the network check and confirm API, LiveKit and MinIO results.
8. Android back from a pushed screen returns to the tab it came from; there is no edge-swipe drawer.

## Workplace directory (Chats tab)

1. Open Chats: "Workplace" header, search, and the chips Chats, Groups, Colleagues, Requests, Voice rooms. With unread messages, Chats and Groups chips show counts.
2. Rows are newest first and mix direct and group chats; a group has a rounded-square avatar. Previews read "You: …" for your messages, "Name: …" in groups, "Photo" for an image, and "This message was deleted".
3. Have a colleague type in a direct chat: the row shows "typing…".
4. Search for a colleague's name, their role and a word from the last message: each finds the row; a nonsense word shows "No matches".
5. Groups shows only groups. With no conversations, Chats offers "Find colleagues", which opens Colleagues.
6. Pull to refresh on each view. Open a row and go back: the unread count clears after reading.
7. In Colleagues choose to request a chat: the view switches to Requests with that person selected.
8. Large text (accessibility sizes): names and previews truncate on one line without overlapping the time or badge.

## Permission checks

1. Queue screen:
   - No queue permission -> no-access page.
   - View-only queue permission -> can view boards/search but cannot issue ticket.
2. Rider screen:
   - No rider permission -> no-access page.
   - View rider + no complete delivery permission -> can view parcel details but action buttons disabled.
3. Receive screen:
   - No receive permission -> no-access page.
   - View-only receive + no update permission -> can scan/view but cannot mark arrival.
4. Receive process screen:
   - No receive permission -> no-access page.
   - No update permission -> edit and confirm-arrived disabled.
5. Frontline workflows:
   - Tap each of the five Operations cards and confirm its titled screen opens instead of Dashboard.
   - Self-service read permission does not enable claim or completion.
   - Call-status permission shows only the current user's branch-scoped assigned calls and does not enable address collection.
   - Address-collection permission does not record a call through the call-status endpoint.
   - Customer read permission does not enable contact editing.
   - Delivery review requires `CanMarkDoorstepCalled` and branch scope.
6. Dashboard identity:
   - IT Officer with rider read permissions remains on the standard Dashboard.
   - Only `userType = RIDER` receives Rider Dashboard and Rider tab presentation.
   - Missing or invalid `userType` falls back to the standard Dashboard.

## Interaction checks

1. Pull-to-refresh works on:
   - Queue
   - Rider
   - Receive
2. Per-action loading labels show correctly:
   - Queue ticket issue
   - Rider given/returned
   - Receive scan process
   - Receive process save/confirm
3. Haptics:
   - Success for successful actions
   - Warning for blocked/validation cases
   - Error for failures

## Status and skeleton checks

1. Status chips render and match status context:
   - In-transit/awaiting states as warning style
   - Arrived/delivered/paid as success style
2. Skeleton cards appear while loading lists on:
   - Queue boards and search results
   - Rider lists
   - Receive incoming list

## Sign-in and start-up

1. Sign in, then close the app and turn on flight mode (or stop the API). Open the app: it opens signed in, showing cached data, and does not return to the sign-in screen.
2. Revoke the device (web: device review) or sign the user out everywhere, then open the app online: it returns to the sign-in screen.

## Conversation screen

1. Open a chat with history: it opens at the newest message; the header shows the name and, in a group, the member count; the latest pinned message shows under the header and tapping it scrolls to it.
2. Consecutive messages from one person within 5 minutes form a group: one sender name (groups), tail on the last bubble. Day chips separate days.
3. Your own messages show one tick, then two ticks once the other person has opened the chat.
4. Long-press someone else's message: six reactions, Reply, Copy text, Pin, Star, Report (no Edit or Delete). React with ❤️: the chip appears; tap the chip again to remove it.
5. Long-press your own message sent less than 5 minutes ago: Edit and Delete show. Edit the text: the bubble shows "edited". Delete it after the confirmation: it reads "This message was deleted" for everyone. After 5 minutes Edit and Delete are gone.
6. Report: pick Other with no note: Report stays disabled. Add a note and report: "Reported" shows.
7. Tap a reply quote: the original message scrolls into view and is outlined for 3 seconds.
8. Scroll up and receive a message: the view stays where you are.
9. The header does not stay on "Connecting…": with the app online the status line clears within a few seconds. Have someone else send a message, react to yours and edit theirs: each change appears without leaving the chat.
10. Long-press a message → Forward: your other chats are listed (direct chats by the person's name), search filters them, an 11th pick is not allowed. Forward to two chats: "Forwarded — Sent to 2 conversations." shows; both chats show the copy with a "Forwarded" label, without the original's reactions. A call message has no Forward.
11. Long-press → Select messages: tick two messages, Copy (paste shows "Sender: text" lines in order), Star (both show a star), Forward. Deleted messages cannot be ticked; Android Back leaves selection.
12. Your own messages show Edit and Delete for 5 minutes, and stars and your reactions show as yours (this checks that the app knows the signed-in user's id).

## Composer

1. With the field empty the round button shows a mic; type and it becomes send; while sending it shows a spinner.
2. Tap the emoji button: the keyboard closes and the emoji panel opens. Place the cursor in the middle of some text and tap an emoji: it goes in at the cursor. Tap the keyboard button: the keyboard returns.
3. Long-press a message → Reply: "Replying to <name>" shows above the bar; the close button cancels it; sending makes a reply with the quote.
4. In a group, type "@": @everyone and colleagues are listed; in a direct chat nothing is listed.
5. With text in the field the camera button hides; with the field empty it shows and takes a photo.

## Chat attachments (new app build)

1. In a conversation tap the attach button: Photos, Camera and File. Pick two photos: each shows a progress bar above the composer, then arrives as its own message in the order picked; the web app shows them as images.
2. Camera: the first time, the app asks for camera access. Deny it: a notice says to allow camera access in Settings. Allow it: the photo is sent.
3. File: pick a PDF. It shows as a row with the name and size; tapping it opens it in another app.
4. Turn on flight mode and send a photo: the row turns into "Not sent" with Retry and Remove. Turn flight mode off and tap Retry: it is sent.
5. Images and files sent from the web app show in the mobile conversation the same way.
6. Pick a file over 10 MB: "File too large … up to 10 MB" shows and nothing is uploaded.

## Image viewer (new app build)

1. In a conversation with several photos, tap one: it opens full screen with "N of M" for that photo; swipe left and right through the others in time order.
2. Pinch to zoom in and drag around; while zoomed, swiping does not change photo. Double-tap zooms in and out. A single tap hides and shows the bars.
3. Info shows the sender ("You" for your own), date and time, file name and size.
4. Save: a notice says it is saving; Android's download notification finishes and the photo is in Pictures/VIPEX in the Gallery. Saving the same photo twice keeps both. On Android 9 or older, storage permission is asked first.
5. A photo whose file is gone shows "This photo did not load." Close and Android Back return to the conversation.
6. Large text and TalkBack: the bar buttons are read as Close, Photo info, Save to phone; the photo reads its name.

## Voice notes (new app build)

1. In a conversation tap the mic: the first time the app asks for microphone access. Deny it: "Microphone off" shows and nothing records.
2. Allow it and tap the mic: the bar shows Delete, a pulsing red dot and the time counting up; the mic becomes a send button. Speak for a few seconds and tap send: an upload row shows, then the note arrives as a player with its length. The web app shows it as a voice note with the same length.
3. Tap play: the progress bar moves and the time counts; tap pause and play again: it carries on. Start another voice note: the first one stops.
4. Record and tap Delete: nothing is sent. Tap the mic and send at once (under 1 second): "Too short" shows and nothing is sent.
5. Leave the conversation while a note plays: playback stops. Leave while recording: the recording is discarded.
6. Record for 5 minutes: recording stops and the note is sent by itself ("N s left" shows in the last 30 seconds).
7. A voice note sent from the web app plays on mobile.
8. With TalkBack on, the buttons read "Record voice note", "Send voice note", "Delete recording", and "Play/Pause voice note".

## Calls (direct and group)

Needs two accounts in the same company with the LiveKit calls module on, and a LiveKit server that accepts the API's key (see the local setup mismatch in `docs/COMMUNICATION_SUITE_SPEC.md`, Mobile app → Calls). Keep the app open on the phone; it does not ring in the background yet.

1. In a direct conversation the header shows Video call and Voice call. Tap Voice call: the app asks for the microphone the first time. Deny: "Call failed" with "Allow the microphone…" shows and no call stays ringing on the other side.
2. Allow and call again: the dark call screen shows the name and "Connecting…", then "Ringing…"; the other person's web or phone rings and the chat gets a call card. If nobody answers, the call stops after 45 seconds and shows "Call ended".
3. Have the other person answer: the status turns into a running time and you hear each other. Mute, Speaker and Camera toggle (the camera shows you top right, mirrored); the other side sees your mute state.
4. Tap the arrow (or Android Back): the green "Return to call · time" strip shows over the app and the call goes on while you open other screens. Tap it to go back.
5. Tap End: the call ends on both sides. Start another call and let the other person hang up: "Call ended" shows for about two seconds and the screen closes.
6. Have someone call you (voice): a full-screen ring shows their name with Decline and Answer, and the phone vibrates. A video call shows Decline, Video and Voice only.
7. Decline: the ring stops, the caller sees "Call declined", and call history lists it as Declined. Let another call ring until the caller cancels: the ring stops by itself. Let one ring for 45 seconds: it stops.
8. Answer: the call screen opens with the caller. Answer the same call on a second device signed in as you: only the first device gets the call.
9. In a group, start a call: members' apps ring with "Name is calling the group". Declining as a member only hides the ring. When a member leaves a live group call with End, the call goes on for the others.
10. Turn the network off for a few seconds during a call and back on: the call screen stays and the other side still lists you in the call.
11. While in a call, the call buttons in conversations are off, and other calls do not ring.
12. In a direct chat, a call card shows Voice call or Video call and the outcome: Completed with a duration after a call that was answered, Not answered on your own unanswered call, Missed on one you did not answer, Declined on one that was declined. Cards update without reopening the chat.
13. In a group, have someone start a call: the card reads "Ongoing — tap Join to take part" with Join. Decline the ring, then tap Join: the call screen opens and you are in the call. After 45 seconds with nobody in the call, or once everyone has left, Join disappears.
14. Workplace → Calls lists your calls newest first with name, ↙/↗ arrow, outcome, Voice/Video, duration and time. Incoming, Outgoing and Missed filter the list; search by name narrows it. A call made while the list is open appears at the top.
15. Tap a direct or group row: the conversation opens. Tap the call button on a row: a call with the same media starts. The button is off during a call.
16. With the API unreachable, Calls shows "Call history did not load" and Try again works once it is back.
17. Calls → New call: the sheet lists eligible colleagues with branch and location; search narrows it; ticking stops at 12; the line under the list says how many will be rung. Choose two and Start: the call screen shows "Conference call", both colleagues' apps or browsers ring with "Conference call", and the call appears in history as Conference call with no conversation to open.
18. Android, background ringing: put the app in the background (Home) and have someone call you. A full-screen call notification (or a heads-up one if full-screen notifications are off for the app) rings with the caller's name and Decline and Answer. Group calls read "Name is calling the group."
19. Press Decline on it: the ringing stops without opening the app; the caller sees Call declined and history shows Declined. On a group call only your ring stops.
20. Ring again and press Answer: the app opens and joins the call (video offers with the camera on). Ring again and tap the notification itself: the app opens on the ring screen. Have the caller cancel while it rings: the notification goes. Leave it ringing: it goes after 45 seconds.
21. In a call, press Home: an "Ongoing calls" notification shows "Voice call in progress" (or video) and the other side still hears you. Tap it: you are back in the app. Press Hang up on it: the call ends and the notification goes.
22. With the Firebase project set up: force-stop the app and have someone call you. The same call notification rings; Decline works without opening the app (the call shows Declined) and Answer opens the app into the call.

## Meetings

1. Workplace → Meetings lists upcoming meetings you host or were invited to with status, time and host; a repeating one reads "Next: … · Every week on Monday". Past shows ended and cancelled ones. With none, the empty text says to schedule on the web app.
2. Create or edit a meeting on the web: the mobile list updates without pulling down.
3. Join → type a code (or paste a `/meet/…` link) → Join opens the meeting. A wrong code shows the hint and Join stays off.
4. Open a meeting: details show status, time, repeat rule (with "until" when it has an end date), code, description and People (host first, guests marked). As host of a scheduled meeting, Cancel meeting asks first and then shows Cancelled; as host of a live meeting, End meeting ends it.
5. A meeting invite card in the chat with the host shows the title, time and Open; Open shows the details.
6. As an invitee, Join meeting more than 10 minutes before the start shows "You can join from …"; within 10 minutes (or once the host is in) the room opens.
7. As a colleague who was not invited, Join shows "Waiting for the host to let you in…". The host's People button shows 1; People → Admit lets you in within a few seconds. Decline shows "The host did not let you in."; Ask again puts you back in the lobby.
8. In the room: the count of people is right, others' tiles show names (web guests as their names, unnamed as Guest), Mute and Camera work (camera asks for permission the first time), the speaker switch toggles speaker and earpiece.
9. Chat: send a message from the phone and from the web; both see each other's. With the chat closed, the Chat button counts new messages.
10. Press Home in the room: the ongoing notification shows and the others still hear you; Hang up on it leaves the meeting.
11. Leave and Android Back ask first; the host sees End for everyone, which ends the meeting for everyone (the web room closes, the list shows Ended).
12. While in a call, Join meeting says to leave the call first.

## Push notifications (new app build with Firebase set up)

Needs `apps/mobile/android/app/google-services.json` in the build (the APK workflow writes it from the `MOBILE_GOOGLE_SERVICES_JSON` secret) and `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` on the server. Without them, check only item 6.

1. Sign in on Android 13+: the app asks to show notifications. Allow: a row for this device appears in `comm_push_tokens` (platform android, active).
2. With the app in the background, have someone mention you in a group: a notification arrives; tapping it opens that conversation.
3. Close the app fully and repeat: tapping the notification starts the app and opens the conversation.
4. With the app open, receive a mention in another conversation: an in-app notice shows instead of a system notification. In the conversation that is open, no notice shows; the message just appears.
5. In Android settings → Apps → Vipex Mobile → Notifications: the channels **Messages** and **Calls** are listed. A notification shows the VIPEX icon and pops up at the top of the screen.
6. Sign out: the device's token row turns inactive, and no more notifications arrive.
7. Build without `google-services.json`: the app starts, signs in and chats normally; no permission prompt, no errors.

## Functional smoke checks

1. Queue:
   - Search parcel
   - Open details
   - Issue ticket
   - Copy and share ticket
2. Rider:
   - Search parcel
   - Open details
   - On web/desktop Delivery Cashier, verify **Finalization** opens by default and only one queue
     is visible. Switch tabs by pointer and keyboard; verify search, pagination, finalization and
     Return to Pickup. Without `CanManageParcelSecondReceiver`, verify **Upcoming Handovers** is
     absent. Check tab labels and table scrolling on narrow and desktop widths.
   - In **Upcoming Handovers**, compare grouped reference, sender/main/second receiver names and
     both phones, details/content, delivery address, route, rider, fees, payments and dates with
     Super Search/parcel details. Check missing values, invalid dates, zero fees and long text;
     **View Details** must open the selected parcel. Finalization remains the first/default tab.
   - Cashier with `CanManageParcelSecondReceiver`: open Delivery Cashier → **Upcoming Handovers**
     on web/desktop, search an Address
     Collected/Dispatched booking; add, replace and remove a second receiver. Verify same-company
     phone reuse, ten-digit/name validation, main receiver rejection and destination-branch scope.
   - Refresh mobile Assigned Deliveries and confirm saved second name/phone appears. Select main
     or second; confirm switching clears the signature, and only the selected recipient signs.
   - With branch OTP enabled, send a code for the main receiver, switch to the second receiver,
     and send a code immediately. Verify both numbers receive their own code and repeat requests
     for either target remain blocked for 60 seconds. Confirm with the second receiver's code
     and signature. Verify the main receiver's token cannot authorize a second-receiver handover
     and that both rider OTP sessions expire on completion. Repeat on web/desktop.
   - With branch OTP disabled, sign as the main receiver and switch to the second receiver.
     Verify the signature pad clears and capture the second receiver's signature on mobile and
     web/desktop.
   - After verifying the OTP (keyboard closes, sheet scrolls), sign on Android and iOS: ink must
     follow the finger inside the pad, including near the edges and after scrolling the sheet.
   - As the assigned rider with `CanCompleteDoorstepDelivery`, open an unsigned handover with
     no second receiver and use **Add second receiver**. Check required name and 10-digit
     primary phone validation. Save a new contact, then repeat with an existing company contact
     and verify their saved name is used. Confirm that saving immediately selects them, keeps
     the collection amounts, starts without an OTP or signature for them, and leaves the parcel
     dispatched. Send their OTP and sign to complete. Repeat with OTP disabled.
   - Try adding a contact with the main receiver's phone, an existing customer's secondary
     number, a reassigned parcel and a pending fee/address change. Verify each error leaves the
     parcel unchanged. While the form is open, have the cashier link a different second receiver.
     Verify the rider's save fails and refresh shows the cashier's contact.
   - Replace/remove the contact after the rider opens confirmation: stale second selection must
     fail without changing status, collections or signature; refresh and try again. Verify a
     completed handover cannot be edited by the cashier and receiver selection appears in audit.
   - Mark given
   - Mark returned
3. Receive:
   - Install Android build `1.0.18` or later from a clean APK install and confirm a black-on-white
     parcel QR is detected while offline, proving the native ML Kit model is bundled.
   - Permanently deny camera permission, confirm **Open Camera Settings** appears, grant access in
     system settings, return to the app, and confirm the camera activates.
   - Open the screen and confirm the incoming count loads automatically and matches the server total for the user's branch.
   - Confirm the camera shows a clearly visible moving scan band with a solid center line and "Scanner active" status before detection.
   - After detection, confirm haptic feedback occurs and the camera is covered by the large **QR detected — Finding incoming parcel…** progress overlay until lookup completes.
   - Scan a current tracking-URL QR and a legacy production `QR-<tracking-code>` sticker.
   - Print a new portrait thermal sticker and verify its 22 mm compact `QR-<tracking-code>` payload
     scans from the physical label, not only from the on-screen preview. Repeat through browser and
     desktop printing at 100% scale with printer enhancement/smoothing disabled. Confirm no booking
     or tracking code is printed beneath the QR.
   - Confirm the scanner starts on the neutral back lens, pinch-to-zoom works, and the Light toggle
     appears only when the device has a torch.
   - Scan a compliant black-on-white print under normal and dim light. Verify blue/dark stock is
     handled with a white 30 mm overlay label or manual search, not accepted as production stock.
   - Cover the QR or introduce glare, then use the scanner card's **Camera not reading?** booking/tracking-code fallback with the code printed beneath the QR. Confirm it opens the same branch-scoped parcel review flow.
   - Repeat scan → parcel review → **Back To Incoming List** at least three times; every return must show a live camera preview without refresh, a dark preview, or `session/invalid-output-configuration`.
   - Force or simulate a camera-session error and confirm the native error message and in-screen **Restart Camera** recovery appear instead of a console error or unexplained dark preview.
   - In both scan-to-receive and consignment receiving, scan while lookup is pending and confirm the
     camera pauses, then resumes and accepts the next scan.
   - Confirm an unreadable, wrong-branch, or non-in-transit QR does not open an unrelated parcel.
   - Search incoming
   - Open receive-process screen
4. Receive process:
   - Edit fields
   - Save edits
   - Confirm arrived
   - After confirming an arrived parcel from both scan and manual search, return to the receive screen with a cleared flow ready for the next parcel.
   - Tap **Back To Incoming List** after opening a parcel from scanning, manual search, and a direct route; each case must open the native parcel scanner screen, never the desktop incoming page.
5. Self-service:
   - With `CanReadSelfServiceBookings`, confirm Self-Service Bookings appears in both the Work tab and
     Operations Hub; without it, confirm both entry points are hidden and direct access is denied.
   - List drafts and confirm each card shows sender, receiver, declared value, submission time,
     expiry, and claim status.
   - With completion permission, open an available draft and confirm it is claimed before the
     completion form appears; with read-only permission, confirm opening does not claim it.
   - Search by sender name, receiver name and a phone typed with spaces; confirm no-match text.
   - With completion permission, tap **Edit booking details**, change contacts, destination
     branch/location, contents and value, save, and confirm the summary and completed parcel use
     the corrections while charge and CS choices are kept. Confirm invalid phones or value block
     save, and that changing a saved customer without `CanUpdateCustomers` shows the server error.
   - Complete sender/receiver/split pay-now drafts.
   - Confirm concurrent claim and expired draft errors do not create bookings.
6. Call center:
   - Confirm Assigned calls contains only the signed-in user's Arrived, Contacted, and Returned to Office assignments for the current branch.
   - Search by booking, tracking, receiver, and telephone; confirm an unassigned parcel cannot be found.
   - Open the device telephone app from an assigned parcel; verify a missing telephone disables the action.
   - Save a missed call with Send arrival SMS and keep for follow-up. Save an unavailable call
     with Keep for follow-up. Confirm both require a next action and remain visible after reload.
   - Call from Delivery addresses and return from the dialer. Confirm no call result was recorded.
   - Try Picked up with a blank response or missing preference. Enter a note, choose Keep for
     follow-up, and verify both the note and open call are visible.
   - Choose Office pickup and verify Awaiting Pickup. Choose Home delivery on another parcel
     and verify it enters Delivery addresses. Check both completed calls in Include saved outcomes.
   - Verify SMS defaults off for Picked up. Opt in and check that the dispatch links to that attempt.
   - Select several eligible parcels, confirm their matching outcome, and verify the maximum
     SMS count is shown when enabled. Verify a stale parcel prevents the entire batch from saving.
   - Enable a second receiver for pickup and verify validation for a missing or short telephone.
   - Verify arrival SMS acceptance, provider failure, and a missing receiver number. Use Send
     arrival SMS to retry and confirm it creates no additional call attempt.
   - Switch to Delivery addresses, validate address and fee, and save collection.
7. Receiving discrepancies:
   - Select expected parcel or enter unmatched identifiers.
   - Require notes and photo; test denied camera and failed photo upload after successful create.
8. Delivery-change review:
   - Approve, reject, handle already-reviewed conflict, and reject another branch.
9. Customers:
   - Search, inspect read-only, update limited contact fields, and handle duplicate-phone conflict.
10. Super Search parcel details (see [Parcel details and history](PARCEL_DETAILS.md#clients)):
    - Search for a saved CS parcel and an unflagged parcel. Verify **CS · Call sender** on the
      flagged result and details. Compare the same parcel in receiving, pickup, and receiver
      signatures, and check a batch with one flagged and one unflagged parcel.
    - Open a home-delivered parcel; switch Overview, People, Payments, Delivery, History.
    - Overview: status, rider line and Created By under it; a deleted parcel shows who deleted it
      and why.
    - People: sender/receiver phones, route, call-center agent, Handled By names.
    - Payments: charges and paid/outstanding totals; each payment shows Received By, voids show
      who voided and why.
    - Delivery: rider, assigned/handed-over/returned times, front desk, confirmations.
    - History: timeline newest first, grouped by day, each entry with user and branch; pull to
      refresh reloads it. With the history endpoint unavailable, the other tabs still load and
      History shows the error.

## Regression checks

1. `bun run --cwd apps/mobile typecheck` passes.
2. Rebuild and install the Android app after native scanner configuration changes; confirm the release APK detects QR codes without a prior model download.
3. Publish a newer Android build while production MinIO uses its internal HTTP endpoint; confirm **Update now** receives an `https://` app URL, downloads the APK, verifies its SHA-256, and opens the installer without the “update URL must use HTTPS” error.
4. Confirm a missing, altered, or expired mobile-update download signature returns 401 and does not stream the APK.
5. Login, forgot, reset, and set password screens still render correctly.
6. Home quick-access links only show modules user has permission for.
7. With the company device-verification module off, sign in and restore a saved native session
   without a device credential. With it on, confirm a pending or revoked device cannot sign in or
   restore a session, and an approved device can. See
   [Native Device Registration](DEVICE_REGISTRATION.md).
8. Typecheck alone does not prove imports resolve at runtime. Run a Metro bundle
   (`npx react-native bundle --platform android --entry-file index.js --bundle-output <tmp>`) and
   confirm no "Unable to resolve module" error. Then scan a parcel on Receive, open the incoming
   receive process, edit the parcel details, and save. It must save without a "cannot find
   module" error. The fix is that Metro now resolves `@/shared/*` from the root `src/`.

## Location Services, Charge Agent and Receiving Quotas

- At a destination with one receiving location, verify booking selects it automatically. With
  multiple locations, require a selection; switch destinations and verify no stale location remains.
- For mobile booking, mobile self-booking completion and the mobile draft editor, verify blank,
  failed/empty, loading and stale pickup locations block submission. Retry a failed lookup.
- Repeat required-location validation on web/desktop self-booking completion: the button stays
  disabled without a valid location and the submit handler cannot send an empty/NULL location.
- Confirm arrival once and verify receipt time, authenticated receiver and pickup location are saved
  together. Repeat with an old status-only mobile client and verify the same backend behavior.
- Open an Awaiting Pickup/called parcel with a missing historical receipt timestamp; Confirm Arrived
  must be disabled in the updated client and a forced POST/legacy PATCH must return 409 without
  changing status, caller or call marker. Repeat with delivered and wrong-branch parcels.
- Run concurrent arrival requests, a mixed eligible/ineligible bulk batch and a stale consignment
  item; verify one receipt at most and no partial updates or backwards status changes.

- Apply migration `0082` to the test database; verify old locations default to both services.
- Disable receiving on a sending-only location and confirm it disappears from mobile pickup
  options, web parcel creation, public self-service and staff completion destination lists.
- Attempt booking from a receiving-only assigned source; expect a clear error and no new parcel.
- Enter a charge and select the required charging agent; retry failed agent lookup, reset the
  form, and confirm missing/foreign/inactive agents cannot submit a valid attributed booking.
- Scan, search and receive above the request quota, including consignment receive/close;
  verify authentication, scope, permissions and duplicate scan prevention still work.
- Verify invalid-token traffic and unrelated parcel updates remain rate limited.
- On web/desktop Self-Service Bookings, search names/phones/content/status, scroll and paginate;
  view without completion rights, correct customer details, contents and declared value, test
  saved-profile permissions and stale edits, and verify pricing survives edits and completion uses
  the corrected contacts, contents and value.

Public self-service in a phone browser: submit a booking, use **New booking** to open a blank
form, and repeat up to 5 total successful submissions for one scan. Verify completed count,
receiver/content isolation, the shared 15-minute server deadline and no New booking button after 5.
Also choose **Multiple receivers**, add 2–5 receivers, use Back from each step, submit once and
verify one booking code per receiver plus the group code; in staff mobile lists verify the
“Group XXXXXXXX · n of N” label and group-code search. Refresh after the limit and require a rescan; rescan and start a fresh batch. This applies to
the public QR website; the staff mobile completion/print workflow is unchanged.

Self-service duplicate prevention: double-tap Submit, retry after a lost response, and send two
concurrent requests with the same token/details. Verify one draft ID, one count increment and the
same success response. Retry changed contents under the used token and require 409. Retry a
failed database save and verify the original token still works. Refresh the success page and
confirm it does not re-POST the previous form.

Delivery cashier shift sales: receive GHS 30 principal and GHS 60 delivery fee, open Sales Report
from the shift, and confirm **To Be Paid received = GHS 30** and **Delivery fees received = GHS 60**.
Keep **Payments = GHS 90**. Verify partial payments, multiple methods/parcels, zero collections,
voided-payment exclusion after refresh, and that unrelated cashier payments and **Outstanding
To Be Paid** are not included in either delivery subtotal. Compare with web and its printout.

Parcel creation customer-name popup: for both sender and receiver, search an existing primary or
secondary phone, select the correct match, tap the pencil and save a corrected name. Confirm ID
and numbers stay unchanged, both roles refresh if the same customer is selected, and the newly
processed parcel/sticker uses the saved name. Test failed updates, blank/overlong names, repeated
Save taps, Cancel and missing `CanUpdateCustomers`. Existing parcel name snapshots must remain
unchanged and no duplicate customer or premature booking should be created.

## Receiving office QA

- Search for an awaiting-pickup parcel with an office in Super Search and Shelf Picker Update.
  For the same booking, confirm the office in Waiting for Pickup or Receiver Cashier as
  applicable, and in the assigned call result and Call Outcome dialog. Correct the office in
  Super Search, then repeat the searches and verify the updated office. Check that a parcel
  without an office still shows its pickup location.

- In web or desktop **Locations**, open Anloga Junction and verify four offices are available.
  Rename one and add another. Check that a case-insensitive duplicate is rejected. Open a
  different receiving location and confirm it has its own office.
- On web or desktop, delete an unused office and confirm it disappears from mobile receiving
  options after reopening the picker. Try deleting an office linked to an active or delivered
  parcel and confirm the office remains. Delete the last unused office at a test location, save
  an unrelated location edit and confirm the office stays deleted.
- Receive a parcel at a single-office location on mobile without selecting an office. Search by
  booking code and verify the automatically assigned location and office in Super Search,
  parcel details and Waiting for Pickup when ready.
- At Anloga Junction, verify mobile Confirm Arrived requires an office. Select Office 3, then
  repeat by web manual receive, web bulk receive and web/mobile consignment scan. Verify the
  saved office and receipt. Test an invalid office ID and confirm neither the parcel nor the
  consignment checklist advances.
- From Super Search, open a parcel's Overview and change Office 3 to Office 4. Return to the
  results and verify Office 4 appears. Check queue and pickup search results for the same parcel.
  Verify the original receipt date. Try the same change from a different branch and after handover.
- Search for a pre-existing parcel at Anloga Junction whose office has not been verified. Confirm
  the location is visible and staff can add the office once confirmed. Public tracking should
  show the assigned location and office for Awaiting Pickup and omit them after handover.

## Other Customer Booking

- With booking permission, open **Other Customer Booking** from both the Operations Hub and
  the Work tab. Check the web **Booking & Shipping** link and direct route. Without booking
  permission, verify the entries are hidden and direct access is denied.
- Look up each eligible sender category by primary or secondary phone. Confirm the name and
  category appear. Look up an Individual-only number and an unknown number, and verify the
  form cannot save. Change the number after selecting a sender and verify selection clears.
- Book with an Individual recipient. Check a normal Business charge, a Family or Friends
  zero-charge booking and a Staff sender with Paid by Sender and To Be Paid. Repeat with a
  Business recipient. Verify the sticker and balance, no receiving employee and rejection of zero.
- Switch to Staff to Staff. Verify zero charge and require an active receiving employee.
  Switch back to Individual and verify that the employee selection clears.
- Change the sender profile to Individual after selecting it. Saving the stale selection
  must fail without creating a booking. The regular Parcel Create flow can still book for
  an Individual sender.

## Parcel handover and booking checks

- Open a self-service draft by its submission code or by either customer's name or phone. Release
  the claim and confirm a different agent can claim it. Try completing the first agent's stale form.
- Create a mobile split booking and collect only the sender share at Sender Cashier. Check the
  remaining receiver balance. Enable home delivery on a second booking and verify that receiving
  routes it to the home-delivery address queue.
- Print CS and home-delivery stickers and confirm different sender and receiver numbers are
  preserved. Reprint from source and destination after correcting the receiver. Check that a
  returned parcel keeps its original tracking code and reprints the same return tag.
- Issue a queue ticket before and after midnight Ghana time. Check location-level enablement,
  new code, Shelf Picker visibility, second receiver phone lookup, hold comment and resume.
- On an assigned delivery, request a surcharge and changed address. Approve it and verify the
  new total. Request and verify an OTP before collecting the signature. Try a token from another
  rider or receiver.
- From Operations, create a complaint with a photo and a saved audio file. Verify the ticket
  and both files can be retrieved by Customer Service. Repeat with each type separately.
  Check file picker cancel, unsupported media, oversized files and a failed upload.
- In Receiver Cashier, delegate a parcel to another receiver cashier in Assist and Cover.
  Verify OTP and save the signature from mobile. Confirm and print in Vipex Desktop, then
  check the original owner's session amount and the report's delegate name.
- Leave a single-parcel handover dialog and Receiver signatures list open in Vipex Desktop.
  Save a signature from mobile. Repeat with the two clients using different API processes.
  Verify the preview loads within about four seconds and the list shows **Ready to confirm**
  within about 15 seconds, without reloading either screen. While mobile Receiver Signatures is
  open, put the app in the background and verify the checks pause, then resume on return. In the
  foreground, confirm single-parcel requests use `wait=0` about every 60 seconds while the
  WebSocket is connected, with an immediate request after each saved or confirmed signature.
- Live push: with the Desktop dialog and list open, save a signature on mobile and verify both
  update within about a second. Block the WebSocket (for example, airplane mode on the desktop's
  network briefly, or stop nginx WebSocket proxying on a test server) and verify the screens fall
  back to the four-second and 7.5-second checks, then return to push after reconnect.

## Rider queue and OTP recovery

- Throttle or fail the history and analytics endpoints. Open **Assigned Deliveries** and
  verify active stops still appear. Stall the assignment endpoint and verify an error and
  **Retry** appear within 20 seconds. Retry after restoring the connection.
- With a dispatched parcel, request an OTP and verify the remaining time starts counting
  down. Enter an incorrect code, check the inline error and verify the rider stays signed
  in. Enter the correct code, reopen the handover, sign and confirm.
- Test near-expiry and expired codes, resend cooldown, slow and rejected SMS, and an
  interrupted send/verify response. The same rider and receiver can resume a valid session.
  A different rider or receiver cannot use the original code or token. A successful
  handover consumes the token.
- On mobile, web and desktop, verify the OTP and leave the handover unsigned. Reopen it after
  the 10-minute code deadline and before the three-hour verification deadline. The saved
  verification should still permit a signature. After the three-hour deadline, confirm that
  the open handover prompts for a fresh OTP and a previous draft signature cannot be submitted.
  Repeat with the app in the background. Verify the server rejects the old token and the new
  OTP and signature allow confirmation.
- Turn **pickup OTP off** for the destination branch and refresh Assigned Deliveries. Open
  Confirm handover: the "Receiver OTP is disabled" notice shows, there are no OTP fields, and
  the signature pad shows straight away. Confirm stays disabled until the receiver signs, then
  succeeds. Repeat on web Rider Current. Turn the setting back on without refreshing and confirm
  the server rejects the handover with "Verify the receiver OTP"; refresh and the OTP step returns.

## Live mobile Queue Management

- Search by receiver number and issue queue tickets for at least three parcels while
  each prior ticket stays open. Verify each parcel gets a unique code and retrying
  one parcel returns its existing code.
- Open Queue Management and Shelf Picker Update on separate devices, with a web
  queue board as well. Issue, hold, resume, assign, reassign and complete a ticket.
  Watch each relevant screen update and confirm the assigned picker sees an in-app notice.
- Check that the board defaults to the staff member's pickup location when enabled,
  filters correctly, and identifies the next unheld ticket per location. Share a ticket
  from a different pickup location and check the location and phone against the ticket.
- Test SMS failure and an interrupted issue response. Confirm that the saved ticket can
  be found or shared. Disconnect live updates and verify refresh on reconnect. Search
  directly by ticket code and verify pagination for a common receiver name.
