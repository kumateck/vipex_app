# 07 — Web and Desktop Modernization

> **Status:** planning document.

## 1. How desktop consumes web [V]

- `apps/desktop` (Electron 37.10.3, Forge 7.11 and electron-builder 26) loads a **remote URL**:
  - dev: `http://localhost:5173/`;
  - packaged: `DESKTOP_WEB_BASE_URLS` → `DESKTOP_WEB_BASE_URL` → a build define → `https://app.vipexparcels.com/` (`apps/desktop/src/main.ts:33,145-163,320-327`).
- The renderer detects Electron and switches to `createHashRouter` (`src/pages/index.tsx:54-72`).
- Desktop-only capabilities go through `window.api` (`apps/desktop/src/preload.ts:41`): device registration, printing (`print:html`, `print:parallel`, `list-printers`), updates, network diagnostics, and open-external.

**Consequence:** every web UI change ships to desktop users as soon as web deploys. There is no separate desktop UI release. Desktop-shell changes (Electron upgrade, IPC hardening) ship only through `desktop-release.yml` on the `desktop` branch, a **protected pipeline that is not changed here**.

## 2. Principles [P]

1. **One UI codebase.** No forked components for desktop. Platform differences go through a `usePlatform()` capability hook, which already partly exists (`getRuntimePlatformLabel`, Electron detection), never through `if (isElectron)` scattered through features.
2. Desktop-native features (printing, device identity, updates) stay behind `window.api` and are typed in one `src/shared/platform/desktop-bridge.ts`, with a web fallback (browser print).
3. Responsive breakpoints come from the token set: 650 shell-mobile, 850 narrow, 1100 medium (ORYX). Operators often run narrow windows next to other apps, so tables must work at 850 px using column priority hiding, not horizontal page scroll.

## 3. Workspace design [P]

- **Shell:** a 56 px icon rail for domains (Operations, Finance, People, Supply, Platform) plus a collapsible 240–296 px panel. The panel's navigation is generated from the permission catalogue (`src/shared/permissions/ui-metadata*.ts`), replacing `src/components/sidebar/navigation.tsx` (1,998 lines). Below 650 px it becomes a sheet.
  - **Implemented (2026-11-12), with changes:** 56 px rail plus a 296 px panel, opt-in through the _Navigation layout_ setting. The sheet breakpoint is 768 px, the existing `useIsMobile` breakpoint. Navigation is **not** generated from the catalogue, which has no URLs or labels. Instead it is split into per-domain data files. The existing ten domain groups are kept. See `docs/NAVIGATION_SHELL.md`.
- **Density:** compact by default on desktop and comfortable on web. The user can change it (appearance store). Control height is 30 or 36 px; table cell padding comes from tokens.
- **Page anatomy:** `PageHeader` (title, breadcrumbs, primary actions), `Toolbar` (search, filters, bulk actions), content (table or form), and a sticky footer for pagination or form actions.
- **Dialogs:** sizes sm (420), md (640), lg (880) and full. A dialog over 640 px becomes a sheet below 850 px. Heavy dialogs are lazy (AGENTS.md rule 6).
- **Keyboard:**
  - `/` focuses page search;
  - `g` then `p` goes to parcels;
  - `Ctrl/Cmd+Enter` submits a form;
  - `Esc` closes;
  - arrow keys move between table rows;
  - `Enter` opens a row.

  Shortcuts are registered through one global listener (AGENTS.md 4.1) and listed in a `?` help dialog.

- **Scrolling:** one scroll container per page (`content-scroller`); tables use internal scroll with a sticky header when `fill` is set; no nested double scrollbars.
- **Session:** the existing screen-timeout guard is kept. On 401 the RTK refresh-retry is kept. On refresh failure the user sees a re-login dialog that **preserves unsaved form state** instead of a hard redirect.
- **Failure recovery:** the desktop load-failure `data:` page (`main.ts:313-317`) is restyled with tokens, inline only, and keeps its retry. The web shows the `PageState` error with Retry.

## 4. Electron security hardening (separate PR, desktop pipeline)

These are security items that go through the existing `desktop` branch release process. **None of them change the pipeline.**

| Item | Change                                                                                 | Evidence                                      |
| ---- | -------------------------------------------------------------------------------------- | --------------------------------------------- |
| E-1  | `app:open-external`: allow only `https:`, `mailto:` and `tel:`                         | `main.ts:738-741`                             |
| E-2  | `webContents.setWindowOpenHandler` denies by default and opens allowed URLs externally | missing                                       |
| E-3  | `will-navigate` guard: only the configured web origins                                 | missing                                       |
| E-4  | IPC handlers check `event.senderFrame.url` against the allowed origins                 | `preload.ts:41` exposes the API to any origin |
| E-5  | Electron 37 → latest stable (45.3.0 at audit time): Chromium security fixes            | 10                                            |
| Kept | `contextIsolation:true`, `nodeIntegration:false`, `sandbox:true`                       | `main.ts:876-879,540-542`                     |

## 5. Mobile

The native app (`apps/mobile`, React Native 0.83) does not import `src/` UI. Shared risk points are only:

- backend API contracts;
- `src/shared/permissions`, if imported (verify at implementation);
- the `bun.lock` root install, since CI's `mobile-apk.yml` runs `bun install`.

Any root dependency change must still pass `bun run --cwd apps/mobile typecheck`. The current baseline passes.

## 6. Acceptance

- Pilot screens are usable at 850×700 and 1366×768, and at 1920×1080 with no horizontal page scroll.
- Desktop: printing receipts and stickers, device registration and auto-update still work on a Windows test build (`make:windows:test`, the existing script).
- Axe check shows no critical violations on pilot screens (WCAG 2.2 AA target).
