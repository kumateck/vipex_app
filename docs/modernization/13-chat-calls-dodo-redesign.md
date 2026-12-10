# 13 — Chat and Calls Redesign (Dodo Workspace pattern)

> **Status:** 2026-12-06, built (uncommitted) on `feature/vipex-design-system-v2`. Owner decision: match the Dodo Workspace desktop chat and calls (look **and** the features ViPex lacks), keep ViPex's own backend, permissions and LiveKit media. First surfaces: chat list and conversation, composer, calls. Builds on the group chat and call answer work already in this branch (migrations 0107, 0108; `docs/COMMUNICATION_SUITE_SPEC.md` → "ViPex v2 Workplace chat and calls").

Reference: `~/Business/Personal/dodo/dodo-workspace-desktop` — `packages/ui/src/components/chat`, `packages/module-workplace/src/components/{directory,conversation,messages,composer,calls}`, `packages/module-calls`, `docs/workplace-chat-parity.md`, screenshots in `docs/images` (`chat-*`, `call-*`, `workplace-*`). The reference is read only; no code is copied with its provider (Dodo API, Agora) contracts.

## Design tokens

`src/shared/theme/chat-tokens.css` (imported by `apps/web/src/globals.css`) maps the Dodo conversation roles onto VIPEX tokens, so every accent, base colour and light/dark mode keeps working: `chat-canvas`, `chat-day`, `bubble-own` (primary), `bubble-incoming` (card), `bubble-meta`, `bubble-accent`, `bubble-quote`, `bubble-own-quote`, `message-highlight`, `unread-badge`, `sender-1…6` (group sender names), `call-stage`, `shadow-bubble`. Use them as Tailwind classes (`bg-bubble-own`, `text-sender-3`, `shadow-bubble`).

## Gap list (Dodo → ViPex)

| Area                | Dodo pattern                                                                                                                                                                                                                                                                     | Before                                                                | Status                                                                                                                  |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Directory           | "Workplace" title with unread chips; audience segments (Colleagues, Groups, Channels, Requests, Call history) as a 2-column grid; Workplace tools row (Find, Files, Requests, Call, Group); search; rows with avatar, presence dot, last time, unread badge; selected row tinted | Contextual sidebar with Chats/Groups/Users/Channels/Requests          | Done — plus My status menu and last-message preview; no Channels segment (owner decision)                               |
| Conversation header | Avatar, name, role · availability; actions: audio call, video call, pinned, starred, select, search, info                                                                                                                                                                        | Codex header with search, info, call buttons                          | Done                                                                                                                    |
| Transcript          | Secondary canvas; day chips; "Beginning of loaded conversation"; clustered bubbles with tail on first; own = primary, incoming = white; group sender name in a sender hue + avatar; time + read tick inside the bubble; jump highlight; typing indicator; pinned message bar     | Message list with items                                               | Done                                                                                                                    |
| Bubble variants     | Text (markdown, mentions), reply quote, image, video, audio, document, file, call, link, deleted, unsupported, upload progress/failed                                                                                                                                            | Text, reply, media, files                                             | Done                                                                                                                    |
| Message actions     | Hover bar (react, reply, more); menu: Pin, Star, Share/Forward, Select messages, Copy text, Edit/Delete own, Report                                                                                                                                                              | Reply, edit, delete, react                                            | Done — pin (shared in groups), star (personal), forward, select, copy, edit/delete, reactions, read ticks, Report (web) |
| Composer            | Mic row; attach; emoji button inside a pill input; round send button; reply preview; mention menu; attachment tray with previews and per-file progress/retry; voice recording with pause/review/cancel; Enter sends, Shift+Enter new line                                        | Codex composer with drafts, replies, mentions, attachments, recording | Done                                                                                                                    |
| Incoming call       | Floating card bottom-right: "Incoming audio call", avatar, name, mute ringtone, Decline / Answer                                                                                                                                                                                 | Codex incoming card + tone                                            | Done                                                                                                                    |
| Active call         | Stage with tiles; controls (mic, camera, screen, devices, hang up); minimized companion card ("Connecting…", Show call, Hang up); device picker; screen picker; permission notices; elapsed time                                                                                 | Codex call room, dock, minimized call                                 | Done — devices, screen, permission notices, minimized card                                                              |
| Call history        | Rows with direction icon, type, outcome, duration, call back                                                                                                                                                                                                                     | Codex call history                                                    | Done                                                                                                                    |

## Landing page

`/communication/chat` shows "Choose a conversation" in both navigation layouts. The old "Team Chat" overview was removed: its DM and group lists already live in the Workplace directory and its status picker became the saved **My status** menu in the directory header.

## No channel list

The owner removed the directory's Channels segment (2026-12-06): channels are not listed, joined or created from the directory. Manage members for a private text channel is in that channel's conversation header (reached by its URL). Voice channels are replaced by WhatsApp-style ongoing group calls: members join from the call bubble and guests join through a guest link shared from the call (2026-12-07; see the spec's Calls section). The voice channel APIs and the create page's channel form remain unlinked.

## Live updates

The socket hook dispatches `communication.message.updated` (refreshes the thread's transcript) and `communication.thread.read` (refreshes its read ticks); the 20-second read-state poll stays as a fallback. Files dropped anywhere on the conversation land in the composer tray (`ChatFileDropZone`). Behaviour is documented in `docs/COMMUNICATION_SUITE_SPEC.md` → "ViPex v2 Workplace chat and calls" (Workplace directory, Conversation and message actions, Composer, Calls, QA 3–7).

## Open items

- Migrations `0109` (meetings), `0110` (call declines), `0111` (message reports) and `0112` (call guest links, repeating meetings) are not applied to any shared database (applied to the local database only).
- Desktop screen and window previews reach users only with a new desktop release.
- Mobile (planned rebuild): no meeting screen, no Report action, cannot open conference calls, no Join on ongoing group call bubbles, uploads still base64, and the composer does not save its tray across restarts.
- Meeting chat is not saved; guests in a call's meeting chat and members in the call workspace's Call chat do not see each other's messages.

## Next work (owner decisions, 2026-12-06)

Status: items 1–7 are **built** (uncommitted; migrations 0109–0112 not yet applied to shared databases). Built one at a time in this order; each item moves to the
canonical spec when it lands.

1. **Meeting links — built** (see [Meetings](../COMMUNICATION_SUITE_SPEC.md#meetings); migration
   `0109` not yet applied; socket updates, invitations, chat and repeats added in item 7). A ViPex meeting (LiveKit room) with a shareable link and an invite list.
   Invitees can be colleagues and outside guests (no account; join by link with a name).
   Meetings are scheduled (shown on the Events calendar) or instant. Someone not invited who
   opens the link waits in a lobby until the host admits or declines them.
2. **Calls — built** (migration `0110` not yet applied; see the spec's Calls section). Record declines (migration `0110`) so declined and missed calls differ; Answer with
   video on the incoming card; conversation-header call-start errors use the same media-error
   messages as the incoming card.
3. **Calls — built** (desktop previews need a desktop release; mobile cannot open conference calls yet). Conference picker for a one-off call with chosen colleagues; in-app screen and
   window previews in the desktop app.
4. **Messages — built** (migration `0111` not yet applied; mobile has no Report action yet; see
   [Reports and moderation](../COMMUNICATION_SUITE_SPEC.md#reports-and-moderation)). Report message into a moderation queue (new permission; review, dismiss or
   delete); last-message preview in chat rows.
5. **Messages — built** (no migration; pins live in message metadata; see
   [Message actions](../COMMUNICATION_SUITE_SPEC.md#conversation-and-message-actions)). Group pins visible to every member; **any member** can pin or unpin for
   everyone (stars stay personal). Mentions only in groups: direct chats have no `@` list.
6. **Composer — built** (web and desktop; see the spec's Composer section). Real upload progress; files waiting in the tray survive a reload.

7. **Gaps closed — built** (2026-12-07, migration `0112`). Ongoing group calls with Join on the call bubble and a guest link shared from the call (replacing voice channels); multipart uploads (`POST /v1/uploads/file`) instead of base64; the Dodo image viewer for chat images; meeting live updates over the socket, meeting chat, invitation emails, chat cards and push notices, and repeating meetings. The mobile meeting screen moves to the mobile rebuild.

## Not in scope yet

Customer audiences, business accounts, files browser, scheduled messages, Agora. Each needs a ViPex backend contract first.
