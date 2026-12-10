# Communication Suite Specification (Internal + Customer Service)

Date: 2026-03-31
Owner: Vipex ERP
Status: Draft for implementation
Status detail:

- Phase 1 backend foundation implemented in `src/server/features/communication/*` and `src/server/features/customer-service/*`
- Module-gating and dependency wiring implemented
- Realtime bus and frontend UX remain planned

## 1. Purpose

This module provides one communication platform for:

1. Internal staff communication (1:1, group chat, channels, calls)
2. Customer service communication (inquiry, complaint, feedback)
3. Controlled hierarchy-aware engagement and auditable collaboration

The goal is to replace fragmented communication (e.g., WhatsApp-only coordination) with role-aware, branch-aware, and location-aware communication integrated into ERP workflows.

## ViPex v2 Workplace chat and calls

Web and Electron use a full-height conversation workspace within the v2 shell, laid out like the
Dodo Workspace desktop chat (see `docs/modernization/13-chat-calls-dodo-redesign.md`). The
contextual sidebar is the **Workplace** directory described below. The thread header exposes call,
pinned, starred, select, loaded-message search and group info actions. The composer supports multiline input, per-account
thread drafts, existing replies, mentions, attachments and recording. Pending text/media-link sends
show Sending or Retry until accepted. Retrying keeps the original client message ID, so a repeated
submission cannot create a duplicate. Files upload as soon as they are added to the composer tray (see Composer below).

### Workplace directory

The panel title reads **Workplace** with unread chips for direct chats and groups (hidden at zero)
and a **My status** menu: Online, Away, Busy or Appear offline, each with a coloured dot. Choosing
one calls `POST /v1/communication/presence`, which saves it and broadcasts
`communication.presence.updated`, so colleagues' presence dots change. The menu shows the status
stored for the signed-in user (Online when none is stored); a failed save shows a toast and keeps
the previous status.
Audience segments in a two-column grid switch the list: Chats (existing direct threads), Colleagues
(people to start or request a chat with), Groups and Requests (count of pending incoming requests); Call history links to the calls page when LiveKit calls are enabled. The tools row has
Find (focuses the list search; from Requests it switches to Colleagues first), Requests, Call (call
history, calls module only) and Group (new group). Each list has a search field. Rows show the
avatar with a presence dot, name, then draft, typing, the last message or role · location, the last activity time
(clock time today, Yesterday, weekday, else `9 Oct`), an `@` badge for unread mentions and an
unread badge. The open conversation's row is tinted. Colleagues outside the user's direct-chat
scope carry a Request tag and open Request to Chat, exactly as before.

**Last-message preview.** `GET /v1/communication/threads` returns `lastMessage` on each thread:
the newest message's sender, type, up to 120 characters of text (whitespace collapsed), whether it
was deleted, and when it was sent. Chat rows show it as `You: …` for your own messages and as the
text for the other person's. Group rows show `Ama: …` (sender's first name) and fall back to
`N members` when the group has no messages. Deleted messages read "Message deleted", calls "Call",
meeting notices "Meeting" and messages with only attachments "Attachment". A draft or typing
indicator still takes the place of the preview. Older servers that send no `lastMessage` keep the
role · location line.

**No channel list.** The directory has no Channels segment (owner decision, 2026-12-06): text and
voice channels are not listed, joined or created from the Workplace directory. The channel APIs and
the create page's channel form (`/communication/chat/create?target=channel`) remain, but nothing in
the UI links to them. A text channel conversation opened by its URL
(`/communication/chat/<threadId>`) still works. When that channel is private, its conversation
header shows **Manage members**: a two-list picker of colleagues (Not in channel / In channel).
Save adds and removes members through `POST /v1/communication/channels/:id/participants` and
`DELETE /v1/communication/channels/:id/participants/:userId`, and the server still decides who may
change membership. Voice channels have no conversation, so their members can no longer be managed
from the web client.

**Landing page.** `/communication/chat` shows "Choose a conversation" with a **New group** button
in both navigation layouts (Classic sidebar and Workspace preview); the Workplace directory in the
sidebar is the way in. The old "Team Chat" overview (thread-type filter, presence list, list of
DMs, groups and channels, Join Voice) is removed: its DM and group lists are in the directory, and
its status picker, which only lasted while the page was open, is now the saved My status menu.

### Conversation and message actions

**Header.** Avatar (with presence for direct chats), name, and `role · availability` for direct
chats or `Group · N members`; actions audio call, video call (calls module only), pinned messages,
starred messages, select messages (hidden below the `sm` width), search loaded messages (Escape
closes) and info (groups).

**Canvas.** Chat canvas tokens, day chips, "Beginning of loaded conversation" once no older page
remains, and "Loading older messages…" while paging. Consecutive messages from one sender on the
same day within 5 minutes cluster; the first bubble carries the tail. Call and meeting bubbles stand
alone. Own bubbles use `bg-bubble-own`, incoming `bg-bubble-incoming` with `shadow-bubble`. In group
and channel threads incoming clusters show the sender name in a stable `text-sender-1…6` hue and
an avatar. Time, pin and star markers, and read ticks for own messages sit inside the bubble. The
typing indicator is an incoming-style bubble.

**Bubble variants.** Text (mentions highlighted), reply quote (jumps to the original when it is
loaded, otherwise a toast says to scroll up), image, video (opens the player), voice/audio, document
(pdf, Office, txt, csv) and file cards, call (audio/video, live status from the call list, missed
states marked), meeting, link card (first `http(s)` link, no remote fetch), Forwarded label,
deleted ("This message was deleted") and unsupported types. The web transcript requests
`includeDeleted=true`, so soft-deleted rows stay in place with their body and metadata already
cleared by the server. Mobile and other clients keep the old behaviour (deleted rows omitted).

**Read ticks.** One tick = sent. Two ticks = every other current member has opened the thread
since the message was sent. Positions come from `GET /communication/messages/read-state`, which
derives each member's newest read message time from existing read receipts (written when a member
opens the thread). The client refreshes it every 20 seconds while focused and on focus.

**Actions.** Hovering or focusing a row shows React, Reply and More. Reactions are one per user:
choosing another emoji replaces yours, choosing yours again (or pressing your reaction chip)
removes it. More offers Reply, Pin/Unpin, Star/Unstar, Forward, Select messages, Copy text, and
Edit/Delete for your own messages inside the existing 5-minute window, and Report for other
people's messages (see [Reports and moderation](#reports-and-moderation)). Stars are always
personal (`starredByUserIds`). In a **group chat**, pins are shared: the menu reads "Pin for
everyone" and "Unpin for everyone", a message any member pinned shows as pinned to every member,
and any member can unpin it, which clears it for everyone (`pinnedByUserIds` keeps who pinned it;
unpinning empties the list). In direct chats (and text channels), pins stay personal. The pinned
bar under the header shows the newest pin; each click jumps to it and steps to the next older one;
its list button opens the pinned panel ("Every member sees these pins, and anyone can unpin them."
in groups). The starred panel works the same way. Panels list up to 100 messages and can unpin or
unstar. Pins made in a group before this change by several members now all show to everyone.

**Select messages.** The selection bar replaces the composer with Cancel, Star, Copy and Forward.
Deleted rows cannot be selected. Copying one message copies its text; several copy
`Sender: text` lines in transcript order.

**Forward.** Pick up to 10 of your conversations. Calls, meetings and deleted messages cannot be
forwarded. Copies keep text, type and attachments, carry `forwardedFrom` (source message, thread,
sender and time) and drop reactions, pins, stars, mentions and reply data, so a forward never
notifies people mentioned in the original. The actor must be a current member of the source thread
and of every target; the request fails before anything is sent if any target is not allowed.

**Endpoints** (internal communication module, authenticated, thread membership required):

| Method | Path                                                                                  | Behaviour                                                                                                                                    |
| ------ | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/v1/communication/messages?threadId=&limit=&includeDeleted=true`                     | Transcript; `includeDeleted` keeps soft-deleted rows                                                                                         |
| `GET`  | `/v1/communication/messages/flagged?threadId=&flag=pinnedByUserIds\|starredByUserIds` | Your pins or stars in the thread (in a group, every pinned message), newest first, max 100                                                   |
| `GET`  | `/v1/communication/messages/read-state?threadId=`                                     | `[{ userId, lastReadMessageAt }]` for the other current members                                                                              |
| `POST` | `/v1/communication/messages/:id/forward` `{ threadIds: string[1..10] }`               | Copies into each target; 400 for deleted/call/meeting/empty sources or more than 10 targets; 403 if not a member of the source or any target |
| `POST` | `/v1/communication/messages/:id/flags`, `/:id/reactions`                              | Unchanged contract; now update metadata under a row lock without setting `editedAt`, and reject deleted messages                             |

**Realtime.** The server now emits `communication.message.updated` (edit, delete, pin, star,
reaction) and `communication.thread.read` (`{ threadId, userId, lastReadMessageAt }`, to the other
members) besides `communication.message.created`. The shared socket hook dispatches both events: an update refreshes that thread's transcript and a
read event refreshes its read ticks, so other members see changes without waiting for the
20-second poll (which stays as a fallback).

### Composer

Layout follows the Dodo Workspace composer: attachment tray, optional link panel, reply or edit strip, a voice row (record voice note, **More** menu), then **Attach files**, a rounded input with an **Emoji** button inside, and a round **Send** button. Code: `src/features/communication/composer/` and `communication-chat-thread-detail/components/chat-thread-composer.tsx`.

Keyboard

- Enter sends; Shift+Enter inserts a new line. Enter while an input method (IME) is composing never sends (checks `isComposing` and keyCode 229).
- In group chats (and text channels), typing `@` opens the mention list (people in the workspace and `@everyone`). ↑/↓ move (wrapping), Enter or Tab inserts, Escape hides it until the next `@`. Sending a message that mentions people asks for confirmation first.
- Direct chats have no mentions: `@` opens no list, nothing is recorded as a mention and nobody gets a mention notice or `@` badge. The server also drops `mentionAll` and `mentionedUserIds` from messages created or edited in a direct chat, so older or mobile clients cannot add them. Mentions already stored in direct chats before this change still count.
- Escape with no list open cancels an edit (and clears the text) or removes the reply.

Drafts: unsent text is kept per user and thread in browser storage (`communication:draft:<user>:<thread>`) and restored when the thread opens. Saving pauses while a message is edited.

Reply and edit: replying shows the quoted sender and text above the input; the reply is attached to the text message, or to the first file when there is no text. Editing shows "Editing message"; Send becomes **Save edit**; files and voice notes cannot be added while editing.

Attachments

- Add with Attach files (several at once), by dropping files on the composer or anywhere on the conversation (`ChatFileDropZone` wraps the transcript), or by pasting files/images (pasting text is unchanged). Folders are rejected.
- Allowed: PNG, JPEG, WebP, MP4, WebM video, MP3/MP4/WAV/WebM/OGG audio, PDF, TXT, ZIP, DOC/DOCX, XLS/XLSX; at most 10 MB each (server limit); at most 10 files waiting at once. Rejected files are reported in a toast.
- Each file uploads as soon as it is added. Its tile shows a thumbnail (images) or file chip, size and status: Preparing… (before the first bytes leave), Uploading n% (share of bytes sent), Finishing… (all bytes sent, waiting for the server), Ready, Sends after upload, Sending…, or the error with **Retry**. Every tile can be removed. Web and desktop send the file itself as multipart form data to `POST /v1/uploads/file` (fields `modelType`, `modelId`, `fileName`, `file`; 10 MB limit; same types as before), through `XMLHttpRequest` so the browser reports bytes sent; a 401 renews the session once and retries. Nothing is turned into base64 and the file is not read into memory first. Server error messages (for example a full store) are shown on the tile.
- On Send the text (if any) is sent first, then every file as its own message in tray order. A file that is still uploading holds back the files after it; a failed upload is skipped and stays in the tray for Retry or removal.
- The queue is shared across conversations in the open app: uploads keep running if you switch threads and their sends resume when you return.
- **The tray survives a reload.** Files waiting in the tray are saved in the browser's IndexedDB (`vipex-composer-tray`) for the signed-in user. After a reload or restart, they come back in their conversations: files that had finished uploading are Ready at once, others upload again (including ones that had failed). Saved files never send by themselves: a send that was requested but not finished returns as a waiting file and needs Send again. A file leaves the store when it is sent or removed. Files older than 7 days are dropped on the next load. Signing out clears every saved file; switching to another account empties the tray in memory, and other accounts' saved files are not shown. Where IndexedDB is unavailable (some private windows), the tray works as before and is lost on reload. Text drafts keep their existing storage.

Voice notes: the mic records audio in the composer (no dialog): Recording m:ss, Pause/Resume (paused time not counted), Stop to review with playback, ✓ to add the note to the tray (sent with the next Send, with its duration), ✕ to discard. If microphone access is blocked or unsupported the reason is shown next to the mic. Video notes still use the Record video dialog under **More**.

More menu: Share a link (hosted media/file URL with optional label; the message text is its caption), Record video, Start call bubble, Schedule meeting.

Delivery: every message carries an idempotent `clientMessageId` (files reuse their tray ID), so a retry never duplicates a message. Messages in one thread are delivered one after another, so they arrive in the order they were sent. Pending own messages show **Sending…**; a failed one shows **Not sent** with **Retry**.

Accessibility: form labelled "Message composer"; the input describes "Enter to send, Shift+Enter for a new line"; mention list is a listbox driven by `aria-activedescendant`; progress bars and status lines are announced; every icon button has a label.

Known limits: the mobile app has no chat attachments yet (it can only send text). The base64 JSON route `POST /v1/uploads` stays for older callers and for mobile complaint-ticket and receiving-discrepancy photos.

**Image viewer.** Clicking an image in a conversation opens a full-screen viewer (`src/components/image-viewer/`, adapted from the Dodo Workspace viewer onto the ViPex dialog and tokens). It steps through every image loaded in the conversation, oldest to newest, with a position counter (buttons or ← and →). It zooms with the buttons, + and −, Ctrl/⌘ + wheel or a trackpad pinch; double-click switches between fit and actual size (also 1), 0 fits again and R rotates. A zoomed image pans by dragging, the wheel or Shift + arrows. F goes full screen; there is a download button and an Info panel with the file name, dimensions, who sent it and when. Escape closes it. The viewer code loads only when an image is first opened.

### Group chats

Use **Groups → New group** to select eligible colleagues, enter a name and description, and choose a
photo. The authenticated company and active branch/location determine the initial scope. Head-office
staff can create company groups. Branch-only staff can create branch groups, and location staff
create location groups. Every invitation is checked against both the actor's scope and the group's
scope. A group role does not change ERP permissions or grant private-chat access.

The creator is the owner. Owners can promote or demote other members. Owners and admins can edit
group information or add eligible colleagues. Only an owner can remove another admin. The owner
cannot be removed or demoted. Removed members lose access to the ongoing chat and call context.
Existing group threads work with the same participant records and can add a description and photo.
Photos are limited to a 64 KiB encoded JPEG, PNG or WebP. The legacy standalone group catalog
remains available. The new Group Info panel uses the group conversation as the source of truth.

Group invitees and details use `GET /v1/communication/groups/invitees` and
`GET /v1/communication/groups/:id`. `PATCH /v1/communication/groups/:id` updates details, roster or
role. These routes require the internal communication module. Creation uses the existing thread
endpoint. Migration `0107_communication_group_details` adds fields to the conversation table.

### Calls

The LiveKit calls module still gates calls. On web and Electron, a direct or group offer shows a floating card at the bottom right of any module. The card reads "Incoming audio call", "Incoming video call" or "Incoming group call" and shows the caller's initials and name. It has Mute ringtone, Decline, Answer and Video (answer with the camera on), all reachable by keyboard and announced to screen readers. Answer and Video first check the microphone. A blocked or missing microphone shows a plain message on the card and does not claim the call. With Video, the camera turns on once the room connects; if the camera is blocked, the stage shows the camera notice and the call stays connected with audio. Decline on a direct offer calls `POST /v1/communication/calls/:id/decline`, which ends the offer as cancelled and records `declinedAt` and `declinedByUserId` (migration `0110_communication_call_decline`). Only a participant other than the caller can decline, and only while it rings. A group offer is only dismissed on that device. The caller's stage then says "Call declined".

The audio and video buttons in the conversation header start calls directly. If the microphone check fails, the message is the same plain-language one the incoming card and call-back use (blocked, not found, in use, unsupported). A direct offer rings for 45 seconds, even if the caller has already connected to the media room. The call becomes active when the recipient joins. Both sides begin with their camera off unless the recipient answers with Video. `POST /v1/communication/calls/:id/answer` claims the offer with a per-answer key. The answering client presents its key when requesting a media token. A second device cannot replace an accepted claim. Terminal and expired calls cannot get new media tokens. LiveKit remains the media provider. Migration `0108_communication_call_answer` adds the persisted answer claim.

**Call stage.** The stage header shows the peer or group, the phase (Connecting…, Ringing…, Connected, Call unavailable) and the elapsed time. Participants appear as tiles on a dark stage, you first. The current speaker gets a highlighted ring, and muted people show a microphone-off chip. Any video tile can be focused. A shared screen takes the main area with the others in a strip.

The controls are microphone, camera, Share screen, Call devices, People, Call chat and Hang up. Call devices lists microphone, speaker and camera, defaulting to the system device. Choices are kept on that device. Share screen asks for an entire screen, a window or (in browsers) a tab, and the browser then picks the exact source. The desktop app instead shows previews of every screen and window (except the ViPex window) in the dialog. The chosen source is shared directly through the `screen-share:list-sources` and `screen-share:choose-source` IPC, which answer only the ViPex main frame. If previews cannot load, or the desktop build is older, the operating system's picker is used as before. Closing a picker is not an error. Meeting rooms use the same dialog.

When the browser or OS blocks the microphone, camera or screen capture, a notice explains how to allow it and offers a retry. If the call cannot start or join, the stage shows "Call unavailable" with the reason, Try again and Close. Reasons include another device answering, an expired offer and missing access.

Escape minimizes the stage and never hangs up. Minimizing shows a companion card with the name, "Connecting…" or the elapsed time, a microphone toggle, Show call and Hang up. Media stays connected while you move between modules. A remote hang-up closes the call and shows "Call ended".

**Ongoing group calls (WhatsApp style).** A group call is not a channel to join. While it is going on, its call bubble in the group chat reads "Ongoing — tap Join to take part" with a **Join** button for members who are not in it; Join checks the microphone and opens the call. The bubble goes back to its normal summary when the call ends (when the last person leaves) or when an unanswered ring expires after 45 seconds. Members who open the call's guest link are sent into the call itself.

**Guest link.** In a connected group call any member can open **Guest link** in the stage header, create a link, copy it and stop it. `POST /v1/communication/calls/:id/guest-link` creates (or returns) a live meeting tied to the call (`comm_meetings.call_id`, migration `0112_communication_meeting_call_links`, not yet applied to shared databases); `GET` returns the open link or null and `DELETE` stops it. The link is the usual `/meet/<code>` page. People who open it join the call's LiveKit room straight away, with no lobby: signed-out visitors give a name and appear on the stage as "Name (guest)". Signed-in group members are sent to the call workspace instead. Stopping the link, or the call ending, ends it; the old code then shows the meeting as ended, and sharing again makes a new code. Guest links are only for group calls (400 for direct and conference calls), need access to the group and the LiveKit calls module, and are refused once the call has ended. Guests use the meeting chat on their page, which members in the call workspace do not see (the workspace keeps its own Call chat).

**Voice channels.** Voice channels are replaced by ongoing group calls and guest links. The voice channel APIs and the create page's unlinked channel form remain for existing data but have no web screens.

**Conference calls.** New call on Call history rings up to 12 chosen colleagues together without creating a group chat. You can only pick colleagues you could add to a group (the same scope as group invitations), and you choose audio or video. `POST /v1/communication/calls/conference` creates a `conference` thread that holds only the call, then rings it like a group call. Conference threads are left out of chat lists. Only call screens ask for them, with `GET /communication/threads?include=conference`. In history, the row is named "Call with Ama, Kofi…", has no conversation link, and call-back rings the same people. The mobile app's thread list does not include conference threads, so mobile users cannot open a conference call from the hub yet. Mobile push for calls works only once Firebase is set up (see [Mobile app](#mobile-app)); a call push only opens the conversation; the ring itself (see [Mobile app](#mobile-app)) needs the app open, because there is no background call service yet.

**Call history.** Call history can be searched and filtered: All, Incoming, Outgoing or Missed. Each row shows the person or group (linking to the conversation), a direction arrow, the outcome (Completed, Missed, Declined, Not answered, In progress, Ringing), audio or video, the duration (`hh:mm:ss`, when recorded) and the time. A call-back button repeats the same media.

An incoming offer that was not joined within 45 seconds, or that was cancelled before anyone joined, is listed as missed. A declined offer is listed as Declined to both people and is not under Missed. Calls declined before migration 0110, and calls the mobile app ends through `PATCH /calls/:id/status`, have no decline record and still show as Missed or "Not answered". Mobile makes and answers direct and group calls and answers conference calls (see [Mobile app](#mobile-app)); when it hangs up it uses `PATCH /calls/:id/status` (decline uses `POST /calls/:id/decline`, which is recorded). Mobile push is built but stays off until Firebase is configured (see [Mobile app](#mobile-app)).

### Meetings

The LiveKit calls module gates meetings (`/communication/meetings`, listed under Internal Communication after Calls). A meeting is a LiveKit room (`meeting-<id>`) with a shareable link `/meet/<code>` (code format `abc-defg-hjk`). Migration `0109_communication_meetings` adds `comm_meetings`, `comm_meeting_invitees` and `comm_meeting_lobby_requests`; migration `0112_communication_meeting_call_links` adds `call_id` (a call's guest link, unique), `recurrence` and `recurrence_until`. Neither has been applied to any shared database.

- **Creating.** The host gives a title, an optional description, Start now (instant) or Schedule (date, time and length 15 min to 2 h), colleagues and outside guests (one per line, `Name <email>` or an email). The total is capped at 100 invitees. Guests need "Allow outside guests" on. Each guest gets a personal link (`?invite=<token>`) that only the host can see and copy. Start now creates an instant meeting and opens it.
- **Joining.** The host can join any time until the meeting ends. Invitees and admitted people join directly. A scheduled meeting opens 10 minutes before its start, or as soon as the host starts it. Meetings count as ended once cancelled, ended, or 2 hours past their scheduled end without starting. Anyone else who opens the link (a colleague who was not invited, a signed-in user from another company, or a signed-out visitor who gives a name) waits in the lobby, and the host admits or declines them from the People panel. A declined person can ask again. With guests turned off, signed-out visitors are refused, but colleagues can still ask. The first join marks the meeting In progress. Media tokens last 4 hours.
- **Managing.** Only the host can edit, invite, remove invitees, cancel (before it starts) or end the meeting. Invitees can see the details. The list has Upcoming and Past tabs. Scheduled meetings that are not cancelled also appear on the Events calendar, where they show Open instead of edit and delete.
- **Live updates.** The web client listens to `communication.meeting.updated` and `communication.meeting.lobby`, so the list, the details page and the host's lobby refresh at once. The host's lobby polls every 4 seconds only while the socket is not connected. A person waiting in the lobby has no socket and still polls every 3 seconds.
- **Invitations.** When a meeting is created, every invited colleague gets a meeting card in their direct chat with the host (title, time, repeat rule, Open link) and a push notice "<host> invited you to a meeting". Invitees with an email address (colleagues and outside guests) get an email with the time in Ghana time (GMT) and their join link (guests' links carry their personal invite token). Editing a meeting invites only the people added. Sending is best effort: a failed email, push or card is logged and does not stop the meeting from saving.
- **Meeting chat.** The Chat control in the meeting room opens a side panel shared by everyone in the room, guests included. Messages go over the LiveKit room's data channel (topic `meeting-chat`); they are not stored, so people who join later, or reload, do not see earlier messages. A message is up to 1,000 characters and the panel keeps the last 200. While the panel is closed the Chat button shows how many new messages arrived.
- **Repeating meetings.** A scheduled meeting can repeat: Every day, Every weekday (Monday to Friday), Every week (same weekday) or Every month (same day; months without that day use their last day), with an optional end date. The link stays the same. When an occurrence ends, or passes its grace period with nobody joining, the meeting moves on to the next occurrence and is scheduled again; after the end date it ends. The list and details show the next time and the rule, for example "Next: Mon, 7 Dec, 10:00 – 11:00 · Every week on Monday" (the end date shows in the edit form). The Events calendar shows each occurrence in its range. Cancelling cancels the whole series. A repeating meeting needs a start time; an end date before the first meeting is refused (400). Times are stepped in UTC, which matches Ghana time.
- **Limits.** The public summary and join endpoints allow 40 requests per minute per IP. At most 30 people can wait in a lobby at once.
- **Not yet.** Mobile cannot create, edit or invite people to meetings, or copy guest links (it lists, shows, joins and runs them; see Mobile app → Meetings). Meeting chat is not saved.

### Mobile app

The mobile app is being rebuilt (plan: `docs/modernization/14-mobile-rebuild.md`). Current state:

- **Chats tab = Workplace directory** (rebuilt, 2026-12-07). Header "Workplace" with the side-menu button, a search field (Chats and Groups views), and view chips: **Chats** (direct and group conversations together, newest first; archived ones are left out), **Groups**, **Colleagues**, **Requests** and **Voice rooms**. Chats, Groups and Requests show how many have something unread. Each row shows the avatar (circle for people, rounded square for groups), name, last message ("You: …" for your own, "Ama: …" in groups, Photo/Voice note/Call for media, "This message was deleted", or "typing…"), time (time today, Yesterday, weekday, then date) and the unread count with an `@` mark when you were mentioned. Pull down to refresh. Empty and no-match states explain what to do. The rows read as one sentence to screen readers. The old local-only Favourites filter and the made-up online dot (it only meant "unread or typing") were removed; mobile has no real presence yet. Colleagues, Requests and Voice rooms keep their existing panes for now.
- **Chats tab badge.** The bottom tab shows the total unread messages, refreshed every 30 seconds while the app is open.
- **Conversation** (rebuilt, 2026-12-07; `src/features/communication/conversation/`). Header with back, avatar (rounded square for groups), name and a status line: who is typing, "N members" in groups, or "Connecting…" while the live connection starts. Video call and Voice call buttons sit on the right (see **Calls** below). Below it, the latest pinned message; tapping it scrolls to the message. The conversation opens at the newest message and stays there as new ones arrive unless you have scrolled up. Messages are sorted by time with day chips (Today, Yesterday, date). Messages from one sender less than 5 minutes apart form a group: the sender's name (groups only, coloured per person) shows on the first bubble and the tail on the last. Each bubble shows the reply quote (tap to jump to the original when it is loaded), the content, "edited", a star if you starred it, the time and, on your own messages, ticks: clock while sending, one tick sent, two ticks once anyone else has read past it (`GET /v1/communication/messages/read-state`, reloaded on each new message and every 20 seconds), red mark if not sent. Reaction chips sit under the bubble; your own is outlined and tapping a chip adds or removes your reaction (one reaction per person). Deleted messages read "This message was deleted".
- **Message menu** (long-press, or the screen reader's actions): six quick reactions, Reply, Forward, Select messages, Copy text, Pin/Unpin, Star/Unstar, and for your own messages in the first 5 minutes Edit (text messages, in a sheet) and Delete (after a confirmation); Report for other people's messages (reason Spam, Harassment, Inappropriate or Other with a required note; `POST /v1/communication/moderation/reports`). Each action reloads the conversation and shows an error notice if it fails. Message info is not on mobile yet.
- **Forward and Select messages** (2026-12-07). Forward opens a sheet listing your other direct and group conversations (newest first; archived ones and voice channels left out; direct chats named after the other person) with a search field; pick up to 10 and tap **Forward (N)**. Each message is sent with `POST /v1/communication/messages/:id/forward` `{ threadIds }`, one after another in conversation order; "Forwarded — Sent to N conversations." confirms it, and a failure shows the server's reason and keeps the sheet open. Calls, meetings, deleted messages and messages still sending cannot be forwarded (the menu hides Forward for them; a selection that holds only such messages shows "Can't forward"). Forwarded copies show a "Forwarded" label above the text. **Select messages** starts selection with the pressed message: tapping (or long-pressing) a message adds or removes it, deleted messages cannot be picked, and the composer is replaced by a bar with Cancel, "N selected", **Star** (stars every selected message you have not starred), **Copy** (one message's text, or `Sender: text` lines in conversation order) and **Forward**. Android Back leaves selection.
- **Live updates** (2026-12-07). While a conversation is open, `communication.message.updated` socket events (edits, deletes, reactions, pins and stars made by anyone) update the message in place without reloading. Read receipts, presence and mention events are received but not used on mobile yet and are not reported as errors; meeting events are used by Meetings (below).
- **Composer** (rebuilt, 2026-12-07; `src/features/communication/composer/`). A rounded bar holds the emoji button, the message field (up to 4,000 characters, grows to about five lines), the attach button and, while the field is empty, the camera button; the round send button beside it sends the text, shows a spinner while sending and, while the field is empty, becomes a **mic** button. The emoji button swaps the keyboard for an emoji panel (the web app's set, in categories); a tapped emoji goes in at the cursor, and the keyboard button brings the keyboard back. Replying shows "Replying to <name>" with the quoted text and a close button above the bar. In groups, typing "@" lists @everyone and matching colleagues. **Voice notes** (2026-12-07, needs the new app build): tapping the mic asks for microphone access the first time, then records straight away; the bar turns into a recording row (Delete, a pulsing red dot, the time, and "N s left" in the last 30 seconds) and the mic becomes a send button. Send uploads the note like an attachment (AAC in an `.m4a` file, mono, 44.1 kHz, 64 kbps; `messageType` `audio`) with `recordingDurationSec` and `durationSec`, the same metadata the web app writes. Delete throws the recording away; recordings under 1 second are not sent ("Too short"); recording stops and sends by itself at 5 minutes; leaving the conversation while recording discards the note. Mobile has no pause/resume or review step before sending (the web composer does). Starting a recording stops any voice note that is playing; a tap on the mic while recording is still starting is ignored.
- **Attachments** (2026-12-07, needs the new app build). The attach button opens a sheet with **Photos and videos** (system photo picker, up to 10), **Camera** (one photo; asks for camera access) and **File** (system file picker, any type, up to 10); the camera button in the bar also takes a photo. Each file is uploaded as multipart form data to `POST /v1/uploads/file` (`modelType` `communication-message`, `modelId` the thread id) with a progress bar, then sent as its own message with the same metadata as the web app (`url`, `kind`, `name`, `contentType`, `sizeBytes`, `uploadId`; `messageType` = image, video, audio or file), one after another in the order picked. Files over 10 MB (the server's upload limit) are refused on the phone with "File too large" before uploading; an upload that takes more than 3 minutes stops with an error. A failed file stays in the strip above the composer with **Retry** and **Remove**. Attachments are not sent as replies and are not saved for later when offline (text messages still are). In the conversation, images show as a picture, audio (voice notes from either app) as a player with play/pause, a progress bar and the time (the saved length until playback starts, then the position), and other files as a row with name and size; only one voice note plays at a time, and playback stops when you leave the conversation; tapping a file row opens the file in another app, and tapping a picture opens the image viewer (below).
- **Image viewer** (2026-12-07, `src/features/communication/image-viewer/`; needs the new app build for Save). Tapping a picture in a conversation opens it full screen on black, with every other picture loaded in that conversation (oldest first; deleted messages left out), starting at the one tapped. Swipe left and right between them; the top bar shows "N of M", Close, **Info** and **Save**. Pinch (up to 4×) or double-tap (2.5×) to zoom, drag to look around while zoomed (swiping between pictures pauses until you zoom back out), double-tap again to zoom out; a single tap hides or shows the bars. **Info** shows who sent it ("You" for your own), the day and time, the file name and its size. **Save** saves the picture to the phone's Pictures/VIPEX folder through Android's download manager (an in-app module, `MediaSaverModule.kt`; no new library), which shows its progress and a notification when it is done; the name keeps the picture's extension with a number added so saves never overwrite each other; Android 9 and older ask for storage access first. A picture that cannot load says "This photo did not load." Pictures outside a conversation (for example search results) still open in another app. Not on mobile: sharing, saving videos or files, and pictures from earlier messages that are not loaded yet.
- **Fixes found against the real API** (2026-12-07; they affect builds already installed):
  - The app opened the socket at `/v1/communication/ws/` (React Native's `URL` adds a trailing slash), which the server answered with 404, so the header stayed on "Connecting…" and typing and live messages never arrived. The app now builds socket URLs as plain strings (`src/lib/socket-url.ts`), and the server also accepts the path with a trailing slash so older installed builds connect without an update. Socket error logs no longer include the sign-in token.
  - The chat screens read the signed-in user's id from `session.user.sub`, which the login response does not send (only the access token has `sub`). On the real server that hid Edit and Delete on your own messages and broke stars, "your reaction", read ticks and "You:" previews. They now use `session.user.id` (`src/lib/session-user.ts`).
  - The upload endpoint returns a path (`/v1/uploads/object/…`), not a full address. The web app loads it from its own origin, but the phone could not load it, so pictures, files and voice notes from the real server would not open. The app now joins the path to the API it is connected to (`src/lib/media-url.ts`).
  - Avatar initials skip bracketed notes ("Kofi Boateng (QA)" → KB, not "K(").
  - LiveKit never loaded on the phone, so voice channels could not connect either. Metro did not bundle `livekit-client`'s `.mjs` build (now in `sourceExts`), the code loaded LiveKit with `import()`, which Metro cannot serve in development for packages in the workspace root, and `livekit-client` could run before `@livekit/react-native` installed `TextDecoder`. Now `index.js` imports `@livekit/react-native` and calls `registerGlobals()` first, and LiveKit is imported statically.
- **Calls** (2026-12-07; `src/features/communication/calls/`). One call at a time, owned by the app (`CallProvider` in the provider tree), so it keeps going while you move between screens. Same rules as the web app:
  - **Start.** Video call or Voice call in the conversation header asks for the microphone (and the camera for video; Android only, iOS asks when the call opens the device), creates the call with `POST /v1/communication/calls`, connects to LiveKit with a token from `POST /calls/:id/livekit-token`, joins over the socket (`communication.call.join` with mute and camera state) and then posts the call card message, as the web does. The buttons are off while you are in another call. A refused permission or a failure shows "Call failed" with the reason and cancels the call on the server so the other side stops ringing.
  - **Ring.** An offer that rings for you (status ringing, not a channel call, not answered, started by someone else, less than 45 seconds old) comes from `communication.call.created/updated` socket events, plus `GET /calls?status=ringing` when the socket connects and when the app returns to the foreground. It opens a full-screen dark screen with the caller (direct), "Name is calling the group" (group) or "Conference call", vibrates until answered, declined, cancelled by the caller or 45 seconds pass. Buttons: Decline and Answer; a video offer has Decline, Video and Voice only. Answering a direct call claims it with `POST /calls/:id/answer` and a new UUID key, and sends the key as `x-communication-answer` for the media token; group and conference calls are joined without a claim. Decline calls `POST /calls/:id/decline` for a direct call (recorded as Declined) and only hides the ring for a group call. While you are in a call, other offers do not ring.
  - **Call screen.** Dark full screen with the name, the status (Connecting…, Ringing…, the running time from when it was answered, or "Call ended" / "Call declined"), the other people as tiles (camera when on, otherwise avatar; microphone-off mark when muted), your camera as a small mirrored picture top right when it is on, and Mute, Speaker, Camera and End. Voice calls start on the earpiece, video calls on the speaker. Mute and camera changes are sent with `communication.call.media.set`. The arrow (or Android Back) minimises the call to a green "Return to call · time" strip over the app; it never hangs up.
  - **End.** End leaves the socket call and, for a direct call or a call you started that is still ringing, sets the status (`ended` once active, `cancelled` before). In a live group call End only removes you. When the other side ends or declines, the screen shows "Call ended" or "Call declined" for about two seconds and closes. A call you start that nobody answers is cancelled after 45 seconds. If the socket drops and comes back during a call, the app joins the call again (the server removes you when your socket closes).
  - **Call cards in chats.** A call message shows Voice call or Video call and how it went from your side, using the conversation's calls (`GET /v1/communication/calls?threadId=…`, kept current by `communication.call.created/updated`): Completed with its duration, Missed, Declined, Not answered (your call nobody answered), Cancelled, Ringing or In progress, the same words as call history; a card whose call is not in the list shows the status saved in the message. In a group, while the call is still going on (active, pending, or ringing for less than 45 seconds) and you are not in it, the card reads "Ongoing — tap Join to take part" with a **Join** button. Join asks for the microphone and joins the call without an answer claim, the way the web does; it is off while you are in another call.
  - **Call history** (Workplace → **Calls**, between Groups and Colleagues). Every direct, group and conference call you can see (`GET /v1/communication/calls`; voice channel calls left out), newest first and kept current from the socket, with a search field (name or outcome) and All / Incoming / Outgoing / Missed. Each row shows the person, group or "Conference call", a ↙ incoming or ↗ outgoing arrow (red for missed and declined), the outcome, Voice or Video, the duration when the call has a start and an end, and the time ("14:05", Yesterday, weekday, date). Tapping a row opens the conversation (not for conference calls); the call button calls back with the same media and is off during a call. Outcomes follow the web rules: an unanswered ring is Missed for the callee once 45 seconds pass, a recorded decline is Declined to both, and a call you made that nobody joined is Not answered. Pull to refresh; a failed load shows "Call history did not load" with Try again. **New call** (next to the search field, off during a call) opens a sheet to ring up to 12 colleagues together without a group chat: Voice or Video, a search by name, branch or location over `GET /v1/communication/groups/invitees` (the same people you could add to a group), tick boxes that stop at 12, a line saying how many will be rung, and Start. It calls `POST /v1/communication/calls/conference` and opens the call screen titled "Conference call"; no call card is posted (there is no chat). The people rung see "Conference call" on the ring.
  - **Background ringing** (Android, 2026-12-07, needs the new app build; uses `@notifee/react-native`). While the app is in the background, a call that rings through the live connection shows a full-screen call notification on its own **Incoming calls** channel (high importance, ringtone looping, category call): title "Incoming voice call", "Incoming video call" or "Incoming group … call", text "Name is calling you." or "Name is calling the group.", and **Decline** and **Answer** buttons. It goes away when the call is answered, declined or cancelled, when the app comes back to the front (the in-app ring screen takes over) and on its own when the 45 second ring window ends. While the app is closed, the call push does the same: the server sends call pushes **data only** (`type: communication.call`, `ring: true`, `callId`, `threadId`, `callType`, `callerName`, `isGroup`, `createdAt`; Android priority high, 45 second time to live) so the app's push handler draws this notification instead of the system showing a plain one; iOS still gets an alert. Tapping the notification, or its full-screen screen, opens the app on the in-app ring screen. **Answer** opens the app and answers once the ringing call has loaded (video offers answer with video). **Decline** works without opening the app: a direct call is declined with `POST /calls/:id/decline` (using the saved session when the app is not running), a group call only stops ringing on this phone. A push that arrives while the app is open does not show a notice for calls; the in-app ring screen already shows them. **Ongoing call:** from joining until the call ends, an ongoing **Ongoing calls** notification ("Voice call in progress" or "Video call in progress") runs a foreground service of type microphone (plus camera on a video call when the camera is allowed), so the call keeps its microphone and camera in the background; tapping it returns to the app, **Hang up** leaves the call. Android permissions added: `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_MICROPHONE`, `FOREGROUND_SERVICE_CAMERA` and `USE_FULL_SCREEN_INTENT` (Android 14+ lets the user turn full-screen notifications off for the app; it then shows as a normal high-priority notification). The app does not show over the lock screen by itself; the notification's buttons work from the lock screen. **Not covered:** a cancelled call does not send a push, so a notification shown while the app is closed stays until the ring window ends (or Decline/Answer, which then find the call ended); ringing while the app is closed needs the Firebase project (see Push); there is no iOS ringing (no iOS project, no CallKit).
  - **Not yet on mobile:** iOS background ringing, guest links, choosing devices, screen sharing, and a held call when another one rings. Voice channels keep their own screen.
  - **Mismatch (local setup):** the local `.env` signs LiveKit tokens with the development key while `LIVEKIT_PUBLIC_URL` points at the hosted LiveKit server, which refuses them (`invalid API key`). Media therefore cannot connect against the local API until it uses a LiveKit server that matches the key (for example `livekit-server --dev` with `LIVEKIT_URL`/`LIVEKIT_PUBLIC_URL` pointing at it). Ringing, answer, decline, cancel and the call screens were checked on Android against the local API; audio and video between two devices were not.
- **Meetings** (2026-12-07, `src/features/communication/meetings/`; no new native library). **Workplace → Meetings** lists meetings you host or were invited to (`GET /v1/communication/meetings?scope=upcoming|past`, chips Upcoming and Past): video or voice icon, title, status (Scheduled, In progress, Ended, Cancelled, the web words), the time with the repeat rule ("Next: Mon, 7 Dec, 10:00 – 11:00 · Every week on Monday"; "Instant meeting" without a start time) and "You are hosting" or "Hosted by …". Pull to refresh; `communication.meeting.updated` socket events reload it. **Join** opens a sheet for a meeting code or a pasted `/meet/<code>` link (same code pattern as the server). Tapping a meeting opens its **details** (`GET /meetings/:id`): status, title, time, repeat rule with its end date, voice or video and the code, description, and People (the host, then invitees; outside guests marked Guest with their email). **Join meeting** shows while it is scheduled or in progress; the host also gets **Cancel meeting** (scheduled; cancels the whole series) or **End meeting** (in progress), each after a confirmation (`POST /meetings/:id/cancel|end`). A **meeting card** in a chat (the invite the server posts in your direct chat with the host) shows the title, time and repeat rule with **Open**, which opens the details. **Joining** (`POST /meetings/join/:code` as the signed-in user, `/communication/meet/[code]`): the host and invitees go straight in once it opens; others wait in the lobby ("Waiting for the host to let you in…", asking again every 3 seconds; **Stop waiting** goes back); a declined person sees "The host did not let you in." with **Ask again** (`askAgain: true`); not yet open shows "You can join from …"; ended or cancelled shows "This meeting has ended."; a group call's guest link says to join it from the group chat. Joining is refused while you are in a call. **Room**: dark screen with the title and how many people are in it, everyone else's tiles (camera or avatar, muted mark; names from LiveKit, unnamed people are "Guest"), your camera small at the top right when on, a speaker/earpiece switch (meetings start on the speaker), and Mute, Camera, Chat, People and Leave. The microphone starts on and the camera off; turning the camera on asks for the camera. **Chat** is the same as the web's (LiveKit data channel, topic `meeting-chat`, up to 1,000 characters, last 200 kept, not saved, guests included); the Chat button counts messages that arrived while it was closed. **People** lists who is in the room and, for the host, who is waiting with **Admit** and **Decline** (`GET /meetings/:id/lobby`, `POST /meetings/:id/lobby/:requestId`); the People button counts people waiting; the lobby reloads on `communication.meeting.lobby` events and every 4 seconds only while the socket is down. **Leave** (and Android Back) asks first; the host can also **End for everyone**. While in the room the ongoing-call notification keeps the microphone and camera working in the background; its **Hang up** leaves the meeting. **Not covered on mobile:** creating, editing and inviting (use the web app), guest links, screen sharing, choosing devices, and getting a fresh media token after a long drop (LiveKit's own reconnect is used). An incoming call still rings while you are in a meeting; answering it while in the meeting is not blocked yet. Not checked on a device yet.
- **Push** (2026-12-07, needs the new app build and a Firebase project). The app uses Firebase Cloud Messaging. After sign-in it asks to show notifications (Android 13+), registers the device token with `POST /v1/communication/push/register` and follows token changes; sign-out removes it with `POST /v1/communication/push/unregister` and deletes it on the device before the session is cleared. A push that arrives while the app is open shows as an in-app notice, except for the conversation already on screen; on Android, notifications use the **Messages** and **Calls** channels (high importance, so they pop up; each can be changed in the system settings) with the VIPEX notification icon; tapping a notification (also one that started the app) opens the conversation, or the voice room for a voice channel call. Call pushes for direct, group and conference calls are data only and ring with the app's own call notification (see Calls → Background ringing). The server sends to FCM HTTP v1 when `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY` are set, gives up on a send after 10 seconds, and switches off tokens FCM reports as gone; Expo tokens from older builds still go to Expo. **Mismatch:** no Firebase project is set up yet (`apps/mobile/android/app/google-services.json` is missing and the server variables are not set), so push stays off in practice; without the file the app builds and runs with push quietly off. There is no iOS project in the repository, so iOS push (APNs) is not set up.

### Reports and moderation

Any participant can **Report** someone else's message from its More menu (not their own, deleted
messages, calls or system notices). The dialog asks for a reason (Spam, Harassment,
Inappropriate, Other) and an optional note of up to 500 characters (required for Other).
`POST /v1/communication/moderation/reports` stores the report in `comm_message_reports`
(migration `0111_communication_message_reports`, not yet applied to any shared database) with a
snapshot of the text (up to 4,000 characters; `[type]` when there is no text), so a later edit does
not change what moderators read. A person can report a message once (409 after that). The sender
is not told.

**Reported messages** (`/communication/moderation`, listed under Internal Communication) needs the
new permission `CanModerateCommunicationMessages`; it is not granted to any role automatically.
Open shows unreviewed reports, oldest first; Reviewed shows the 200 most recently reviewed. Each
row shows the reason, the reporter and time, the snapshot, the sender, the conversation, when it was
sent and the note. A moderator can **Dismiss** the report (the message stays) or **Remove
message** after a confirmation: the message is soft-deleted with the reason "Removed by a
moderator after a report", every open report on it closes, and members see "This message was
deleted" through the usual message update. Reviewing a report that is already closed returns 409.
The queue covers the moderator's company only. Mobile has no Report action or queue yet.

### QA scenarios

1. Use a location user, branch-level user, head-office user, and a colleague in another branch.
   Verify direct-chat scope and Request to Chat approval, decline and pending states in the revised UI.
2. Create a group with eligible members, set its photo and description, and reopen Group Info.
   Promote a member, verify their allowed actions, demote them, and remove them. Verify that
   nonmembers cannot read group details and that the owner cannot be removed.
3. Send consecutive messages, switch chats, and return to verify drafts and transcript. Repeat a
   send with the same client ID and verify one persisted message. Verify existing replies, mentions,
   edit/delete windows, media uploads, and recording.
4. With two signed-in sessions, ring while the recipient is on another module. Wait for the
   caller to connect, then confirm the offer still rings and answer. Verify that the camera starts
   off and the first click turns it on. Minimize and navigate while receiving audio. Verify screen
   sharing, expiry, duplicate answer rejection,
   missed history and remote hangup. Repeat in Electron with a minimized window and verify the
   mobile client can still enter a call through its existing path. Decline from the card and check
   the caller sees "Call declined" and both histories say Declined (not under Missed); let a
   second offer expire and check it appears under Missed. Answer a third offer with Video and
   check the camera is on once connected (and that a blocked camera shows the notice but keeps
   audio). Block the microphone and start a call from the conversation header; check the toast
   gives the plain message. Start a New call with two colleagues (video) and check both get a
   group-style offer, history names "Call with …" without a conversation link, and call-back
   rings both. Try a colleague outside your group scope through the API and check 403. In the
   desktop app, open Share screen and check screen and window previews (no ViPex window), share
   a window directly, then on an older desktop build check the system picker still appears. Block the microphone and answer, and
   check the card's message. Block the camera mid-call and use Retry camera. Open Call devices,
   switch the speaker, and share a window. Press Escape and check the call minimizes and keeps
   audio. Check light and dark mode, and reduced motion (no slide-in or pulse).
5. Message actions: as two members, react, change and remove a reaction; in a direct chat pin and
   star messages and confirm the other member sees no pin or star; in a group, pin a message as
   one member and confirm the other sees it pinned (bar and bubble) with "Unpin for everyone",
   unpin it as the other member and confirm it disappears for both, and confirm stars stay
   personal; in a direct chat type `@` and confirm no list opens, then in a group confirm the list
   opens and a mention notifies; step through the pinned bar; open the pinned
   and starred panels and unpin from them. Forward one message and a selection of three to a group
   and a direct chat; confirm the Forwarded label, no copied reactions or mention notifications,
   and that a call bubble cannot be forwarded. Delete your own message within 5 minutes and confirm
   both sides show "This message was deleted". Send a message and confirm one tick, then two ticks
   after the peer opens the thread (within about 20 seconds). Check light and dark mode, keyboard
   use of the hover actions and More menu, and the Workplace directory segments, search and
   unread badges.
6. Disable internal chat or LiveKit calls. Verify the corresponding actions are unavailable and
   protected HTTP endpoints reject unauthorized use.
7. Composer:
   - Enter sends; Shift+Enter adds a line; with a Japanese/Chinese IME, Enter that commits a candidate does not send.
   - `@` + arrows + Enter inserts the handle; Escape closes the list and a second Escape cancels the reply.
   - Add 3 images, the 2nd fails (e.g. > 10 MB rejected, or network off): 1st and 3rd arrive in order, 2nd stays with Retry.
   - Type text + attach 2 files + reply: text arrives first carrying the reply, files follow in order.
   - Paste a screenshot → tray tile; paste plain text → text only.
   - Record, pause 5 s, resume, stop: duration excludes the pause; playback works; ✓ adds to tray; Send posts an audio message with duration.
   - Start an upload, switch thread, come back: tile still there and finishes; Send works.
   - With network throttling, add a 9 MB file: the tile moves through Preparing… and Uploading n%, then Finishing… and Ready.
   - In the network panel, an attachment upload is a multipart `POST /v1/uploads/file`, not a JSON body with base64.
   - Add two files, let one finish, reload while the other uploads: both come back, the finished one Ready and the other uploading again; nothing sends until Send. Remove one and reload: it stays gone. Send the rest and reload: the tray is empty.
   - Sign out and back in (or sign in as someone else): no saved files appear.
   - Kill network, send text: Not sent + Retry; Retry delivers once (no duplicate).
   - Light and dark mode; keyboard only (Tab to Attach, Emoji, Send).
8. Directory and landing page: open `/communication/chat` in both navigation layouts and confirm
   "Choose a conversation". Set My status to Busy, reload, and confirm it stays Busy; on a second
   session confirm the colleague's dot changes. Confirm the directory shows Chats, Colleagues,
   Groups, Requests and Call history, with no Channels segment. Open a private text channel by
   its URL, use Manage members in its header, add and remove a member, save, and confirm the
   change; with the network off, confirm a toast and no change. A public channel or a group shows
   no Manage members. Check light and dark mode.
9. Meetings: create a scheduled meeting with one colleague and one guest; copy the guest's
   personal link and open it signed out, and confirm it joins without the lobby once open. Open
   the plain link signed out as another name and confirm "Waiting for the host"; admit from People
   and confirm entry; decline a second visitor and confirm "Ask again". Try an invitee 20 minutes
   early (not started) and after cancel (ended). Turn guests off and confirm a signed-out visitor is
   refused. Start now and confirm the room opens. Confirm the meeting shows on the Events calendar
   with Open. Check light and dark mode.
10. Reports and last-message preview: as a member, report a colleague's message as Spam, then try
    again and confirm "You already reported this message". Confirm your own messages, deleted
    messages and call bubbles have no Report item, and that Other needs a note. As a user without
    `CanModerateCommunicationMessages`, confirm Reported messages is hidden and the URL shows
    Access Denied, and the list API returns 403. As a moderator, Dismiss one report, Remove the
    message of another, and confirm both appear under Reviewed with who and when, and that the
    removed message reads "This message was deleted" for both members. Confirm chat rows show
    `You: …` after you send, the other person's text after they send, and group rows show
    `Name: …`. Check light and dark mode.
11. Group calls and guest links (needs migration 0112):

- Start a group call as one member. A second member sees the call bubble say "Ongoing — tap Join to take part" with Join; Join opens the call. End the call (everyone leaves) and check the bubble loses Join. Let a ring expire unanswered and check the same.
- In the connected call, open Guest link, create and copy it. Open it signed out in another browser, give a name and check you join at once (no lobby) and appear as "Name (guest)" to members. Open it as a signed-in group member and check you land in the call workspace.
- Stop the link: the open page can no longer join and the old code shows ended. Create it again and check the code is new. Hang up as the last member and check the link stops working.
- Through the API, ask for a guest link on a direct call (400), on an ended call (400) and as someone outside the group (403).

12. Image viewer: in a chat with several images, open one, step with ← and →, zoom with + and Ctrl/⌘ + wheel, drag to pan, press 0 and 1, R, F, open Info (file name, dimensions, sender, time), download, and close with Escape. Check light and dark mode.
13. Meetings:
    - Create a scheduled meeting with a colleague and an outside guest with an email. The colleague gets a meeting card in the direct chat with the host and a push; both get an email with the right Ghana time and their own link. Edit the meeting and add a third person: only that person is invited.
    - With the host on the details page and a visitor asking to join from the link, the request appears at once (no 4-second wait). Admit them and check the visitor's page joins within about 3 seconds.
    - In the room, open Chat with a guest and a colleague present: messages appear for all three, the closed panel shows a count of new messages, and a person who joins later sees no earlier messages.
    - Make a weekly meeting with an end date 3 weeks out. The Events calendar shows each week. End the first occurrence: the meeting is scheduled for the next week with the same link. Let an occurrence pass with nobody joining: on next load it shows the following week. After the end date it is ended. Try an end date before the start (400) and Repeat without a start time (400). Cancel and check the whole series is gone.

## 2. Business Scope

### 2.1 Internal communication outcomes

1. Reduce parcel-operation delays between location, branch, and head office
2. Standardize escalation to higher-level officers
3. Enable persistent team channels and management call channels
4. Link conversations to operational entities (parcel, consignment, payment)

### 2.2 Customer communication outcomes

1. Centralize customer inquiries in structured tickets
2. Improve visibility of SLA performance
3. Enable branch/location ownership and escalation workflow
4. Capture feedback and quality metrics per branch/location/team

## 3. Organization Model

Communication permission and visibility derive from company structure:

1. Company
2. Branch (main branch)
3. Location (sub-branch under branch)
4. Head office (administrative/global)

Each user profile must expose:

1. `companyId`
2. `branchId` (nullable)
3. `locationId` (nullable)
4. `roleId`
5. `jobTitleId`
6. `isHeadOffice` (boolean)
7. `communicationTier` (derived, integer/string rank)

## 4. Internal Communication Rules

### 4.1 1:1 direct messaging policy

1. Same location peers: instant chat allowed
2. Same branch (different locations): allowed by branch policy
3. Lower tier to higher tier: requires Engagement Request approval
4. Higher tier to lower tier: allowed unless blocked by policy
5. Head office to branch/location: allowed by policy

### 4.2 Engagement Request flow (mandatory for upward communication)

1. Requester selects target user
2. Request reason required (enum)
3. Optional linked entity (`parcelId`, `bookingCode`, `paymentId`, etc.)
4. Approver can `approve` or `decline`
5. On approve: direct thread is created/unlocked
6. Access can be permanent or expiry-based (e.g., 7 days)
7. All actions written to audit log

### 4.3 Group and channel creation scope

Creator can create communication spaces only within governed scope:

1. Location-level user:
   1. Location supervisors
   2. Location junior officers
   3. Entire location members
2. Branch-level manager:
   1. Entire branch
   2. All locations in branch
   3. Selected locations in branch
3. Head office:
   1. Cross-branch channels
   2. Company-wide announcements
   3. Executive channels

## 5. Real-Time and Call Architecture

### 5.1 Text and presence

1. Transport: WebSocket (Bun server + horizontal scale via Redis pub/sub)
2. Persistence: Postgres
3. Realtime events:
   1. message.created
   2. message.updated
   3. message.deleted (soft)
   4. participant.typing
   5. participant.presence
   6. read.receipt.updated

### 5.2 Calls (LiveKit)

1. LiveKit handles audio/video/screen-share
2. Backend mints short-lived LiveKit tokens
3. Room access authorized by thread/group/channel membership + RBAC
4. Call session metadata persisted in ERP DB
5. Optional recording policy for management channels

## 6. Customer Communication Model

### 6.1 Product boundary

Customer communication is ticket-first, chat-enabled:

1. Conversation (message stream)
2. Ticket (workflow state + SLA)
3. Feedback (CSAT/NPS/comment)

### 6.2 Intake channels

1. Call center logged interactions
2. Web customer portal chat
3. WhatsApp integration (future phase)
4. Email integration (future phase)

### 6.3 Ticket ownership and routing

Each ticket must have:

1. `ownerUserId`
2. `ownerTeam` / `ownerQueue`
3. `branchId` and optional `locationId`
4. Linked parcel/booking/tracking when available

### 6.4 Core ticket statuses

1. new
2. open
3. pending-customer
4. pending-internal
5. escalated
6. resolved
7. closed

## 7. SLA and Escalation

### 7.1 SLA dimensions

1. First response SLA
2. Resolution SLA
3. Escalation SLA

### 7.2 Escalation chain

1. Agent -> Supervisor
2. Supervisor -> Branch manager
3. Branch manager -> Head office operations / customer service lead

### 7.3 SLA triggers

1. warning before breach
2. breach events and dashboard counters
3. optional auto-reassign after timeout

## 8. Data Model (Draft)

## 8.1 Internal chat tables

1. `comm_threads`
2. `comm_thread_participants`
3. `comm_messages`
4. `comm_message_attachments`
5. `comm_read_receipts`
6. `comm_engagement_requests`
7. `comm_groups`
8. `comm_group_members`
9. `comm_channels`
10. `comm_channel_members`
11. `comm_presence`

## 8.2 Call tables

1. `comm_call_sessions`
2. `comm_call_participants`
3. `comm_call_recordings` (optional)

## 8.3 Customer service tables

1. `cs_conversations`
2. `cs_conversation_messages`
3. `cs_tickets`
4. `cs_ticket_events`
5. `cs_sla_policies`
6. `cs_feedback`

## 8.4 Common column standards

Every table should include where relevant:

1. `id` (varchar(25))
2. `company_id`
3. `branch_id` (nullable)
4. `location_id` (nullable)
5. `created_by`
6. `created_at`
7. `updated_at`
8. `is_deleted` (soft delete)
9. `deleted_by`, `deleted_at`, `delete_reason` (for soft-delete auditability)

## 9. API Contract (Draft)

## 9. API Contract (Current + Planned)

## 9.1 Internal communication APIs (current implementation)

1. `POST /v1/communication/engagement-requests`
2. `POST /v1/communication/engagement-requests/:id/approve`
3. `POST /v1/communication/engagement-requests/:id/decline`
4. `GET /v1/communication/threads`
5. `POST /v1/communication/threads`
6. `GET /v1/communication/messages`
7. `POST /v1/communication/messages`
8. `GET /v1/communication/channels`
9. `POST /v1/communication/channels`
10. `GET /v1/communication/groups`
11. `POST /v1/communication/groups`
12. `GET /v1/communication/presence`
13. `POST /v1/communication/presence`

## 9.2 LiveKit APIs (current implementation)

1. `GET /v1/communication/calls`
2. `POST /v1/communication/calls`
3. `POST /v1/communication/calls/token` (planned)
4. `POST /v1/communication/calls/sessions` (planned refinement)
5. `PATCH /v1/communication/calls/sessions/:id/end` (planned refinement)
6. `GET /v1/communication/calls/sessions/:id` (planned refinement)

## 9.3 Customer service APIs (current implementation)

1. `GET /v1/customer-service/conversations`
2. `POST /v1/customer-service/conversations`
3. `GET /v1/customer-service/tickets`
4. `POST /v1/customer-service/tickets`
5. `GET /v1/customer-service/sla`
6. `POST /v1/customer-service/sla`
7. `GET /v1/customer-service/feedback`
8. `POST /v1/customer-service/feedback`

## 10. Permission Catalog (RBAC)

Define unique permission keys for each action.

## 10.1 Internal messaging

1. `CanReadCommunicationThreads`
2. `CanCreateDirectChats`
3. `CanCreateGroupChats`
4. `CanCreateLocationChannels`
5. `CanCreateBranchChannels`
6. `CanCreateCrossBranchChannels`
7. `CanSendMessages`
8. `CanEditOwnMessages`
9. `CanDeleteOwnMessages`
10. `CanModerateChannelMessages`
11. `CanManageChannelMembers`
12. `CanModerateCommunicationMessages` (built: review reported chat messages, dismiss reports or remove messages; see [Reports and moderation](#reports-and-moderation))

## 10.2 Engagement requests

1. `CanCreateEngagementRequests`
2. `CanApproveEngagementRequests`
3. `CanDeclineEngagementRequests`
4. `CanOverrideEngagementRestrictions`

## 10.3 Calls

1. `CanStartAudioCalls`
2. `CanStartVideoCalls`
3. `CanShareScreen`
4. `CanJoinManagementCallChannels`
5. `CanAccessCallRecordings`

## 10.4 Customer service

1. `CanReadCustomerTickets`
2. `CanCreateCustomerTickets`
3. `CanReplyCustomerTickets`
4. `CanEscalateCustomerTickets`
5. `CanResolveCustomerTickets`
6. `CanCloseCustomerTickets`
7. `CanManageSlaPolicies`
8. `CanReadCustomerFeedback`

## 10.5 Audit and governance

1. `CanReadCommunicationAudit`
2. `CanExportCommunicationLogs`
3. `CanReadDeletedCommunicationRecords`

## 11. UX Flows

## 11.1 Web/Desktop internal UX

1. Left panel: channels/groups/direct messages
2. Middle panel: conversation timeline + linked ERP entities
3. Right panel: participants, permissions, call actions
4. Header actions:
   1. Start audio call
   2. Start video call
   3. Share screen
   4. Link parcel/consignment

## 11.2 Mobile internal UX

1. Inbox list with unread counters
2. Thread screen optimized for quick response and attachment capture
3. One-tap call join for location supervisors and riders
4. Low-bandwidth mode (voice-first fallback)

## 11.3 Customer service UX

1. Unified inbox by queue/team
2. Ticket details with timeline and SLA clock
3. Quick actions: assign, escalate, request customer info, resolve
4. Feedback capture panel on closure

## 12. Analytics and KPIs

Track by branch/location/team:

1. Internal median first reply time
2. Engagement request approval time
3. Open channel unresolved mentions
4. Customer first response SLA compliance
5. Ticket resolution SLA compliance
6. Escalation rate
7. Reopen rate
8. CSAT score

## 13. Security and Compliance

1. Tokenized access only; no static credentials in clients
2. Message retention policy configurable by company
3. Attachment virus scanning and MIME restriction
4. Edit/delete policy with immutable audit trail
5. Rate limiting for spam prevention
6. Access revocation immediate on user deactivation

## 14. Implementation Roadmap

### Phase 1: Internal chat core

1. Threads (direct/group)
2. Engagement requests
3. Scope-based group creation
4. Basic real-time and read receipts
5. Permission guards and audit logs

### Phase 2: LiveKit calls

1. Audio/video/screen-share
2. Call channel creation and membership control
3. Session logging and optional recordings

### Phase 3: Customer service suite

1. Ticket + conversation model
2. SLA policy and escalation engine
3. Feedback workflow

### Phase 4: Omnichannel expansion

1. WhatsApp integration
2. Email integration
3. Advanced analytics dashboard

## 15. Immediate Build Tasks (Recommended next sprint)

1. Add module flags:
   1. `communication_internal`
   2. `communication_customer_service`
   3. `communication_calls_livekit`
2. Add permission keys listed in section 10
3. Create migrations for section 8 core tables
4. Implement engagement-request API and UI first
5. Implement direct/group realtime messaging second
6. Integrate LiveKit token endpoint and start/join flow third
7. Add customer ticket MVP fourth

## 16. Decision Notes

1. LiveKit is selected for meeting/call capability
2. Internal text communication remains ERP-native for control and audit
3. Customer communication is ticket-centered, not free-form only
4. Upward communication requires approval unless explicit override permission exists

## Mobile complaint ticket attachments

Operations shows **Create complaint ticket** when the company has the Customer Service module.
A staff member can describe a complaint, identify a booking, attach photos, attach existing
voice recordings from Files, or combine these. The form supports up to five photos or audio files,
up to 5 MB each and 12 MB total. Native file picking requires a mobile build that includes the
attachment picker.

A successful submission creates the ticket, its creation event and the attachment records
together. The server validates allowed photo/audio MIME types and sizes. If storage or ticket
creation fails, the form retains the user's input for retry and staged uploads are removed
where storage is available. Attachment downloads require an authenticated company account
with the Customer Service module, and use the complaint's attachment endpoint.

QA covers photo-only, audio-only and mixed submissions, a cancelled file selection, size and
type rejection, an unavailable storage service, and attachment access from another company.
