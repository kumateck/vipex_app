# 08 — Implementation Roadmap

> **Status:** planning document.
> **Effort scale:** S ≤ 3 dev-days, M ≤ 2 weeks, L ≤ 4 weeks, for one engineer or agent with review. Estimates are **[A]**.
> **Shared rules for every phase:**
>
> - Work happens in `../vipex_app-design-v2` on `feat/vipex-design-system-v2`, or on sub-branches cut from it.
> - No changes to `.github/`, `Dockerfile`, `docker-compose.yml`, or the package scripts that CI uses.
> - Gate commands: `bun run routes:generate && bun run lint && bun run typecheck && bun test <scoped> && bun run build:web && bunx tsc -p apps/desktop/tsconfig.json --noEmit`.

## Phase 0: Discovery and baseline. **Done**, 2026-11-12

- **Delivered:** this folder, the worktree, the static baselines (01 §3), and the dependency table (10).
- **Remaining:** staging measurements (06 §3). These need access (D-7).

## Phase 1: Design-system foundation (M–L)

**Depends on:** approval of D-1 and D-2.

**Files**

- `src/shared/theme/*` (new).
- `src/stores/appearance-store.ts`.
- `src/components/providers/theme.tsx`.
- `apps/web/src/globals.css`, `styles/globals.css`, `apps/web/src/*.css` (recipes).
- `src/features/appearance/*`.
- `src/components/ui/*`: token classes only.

**Packages:** tailwindcss and @tailwindcss/vite 4.3.5, react 19.3.1, radix-ui 1.8.1, lucide-react 1.x, date-fns, zustand. Phase 1b covers react-router 7.18 → 8 and vite 8; each gets its own commit and regression pass.

**Tasks**

1. Token layer: palette generator, density and interface tokens, document scale.
2. Appearance-store migration (version bump plus `migrate()` mapping old recipes to profiles).
3. One `globals.css`; remove unused recipes.
4. Replace the 231 hard-coded palette classes with semantic tokens (status colours become `--status-*`).
5. Shell: rail plus panel, with navigation generated from the permission catalogue (old `navigation.tsx` kept behind a flag until parity is proven). _Done as an opt-in preview; navigation split by domain instead of generated (D-2 revised). See `docs/NAVIGATION_SHELL.md`._
6. Primitives: `PageHeader`, `Toolbar`, `PageState`.

**Risks and mitigations**

- Visual change on every screen → screenshot-diff review of 20 key screens. Status colours must keep their meaning (red is overdue, green is paid).
- Users' saved appearance → migration test.

**Acceptance**

- CSS under 400 kB uncompressed (stretch goal 250 kB).
- No hard-coded palette classes outside `src/shared/theme` (lint rule).
- Light and dark contrast ≥ 4.5:1 for body text (axe).
- Navigation shows exactly the same items per role as today (snapshot test per role from `ROUTE_PERMISSION_MATRIX.md`).

**Rollback:** revert the phase merge. Old appearance data is kept under the previous storage key for one release.

## Phase 2: Shared DataTable (M)

**Depends on:** Phase 1 tokens. Detail is in 04.

**Files:** `src/shared/datatable/*` (new), `src/components/datatable/*` (becomes an adapter), 72 column files (one import line each), `src/components/datagrid` (delete).

**Packages:** @tanstack/react-table 9.3.x, react-virtual 3.14.x. Dev only: @testing-library/react, happy-dom (see 09).

**Acceptance:** 04 §6. All 61 call sites unchanged and passing.

**Rollback:** the TanStack upgrade is one revertible commit; the adapter keeps old props.

## Phase 3: Forms, dialogs and actions (M)

**Depends on:** Phase 1. Detail is in 05.

**Files:** `src/shared/forms/*`, `src/shared/actions/*` (new); 3 low-risk create/edit features.

**Packages:** react-hook-form 7.92, zod 4.6, @hookform/resolvers 7 (major), react-day-picker 10 (major, inside the VIPEX picker components).

**Acceptance:** 05 §8. `lint:architecture` and `lint:date-inputs` still pass.

**Rollback:** each migrated form is its own commit.

## Phase 4: API and performance engineering (L)

**Depends on:** staging baselines (D-7) and the audit decision (D-3). Detail is in 06.

**Files:**

- `src/server/middlewares/{audit-trail,rate-limit}.ts`, `src/server/plugins/auth.ts`.
- `src/server/features/{procurement,reporting,inventory,...}/service.ts`.
- New vetted SQL migrations in `drizzle/`.
- `apps/web/vite.config.ts` (`manualChunks` only; the output dir is unchanged).

**Packages:** elysia 1.4.32, drizzle-orm 0.45.x, RTK 2.14, postgres.js 4 (separate commit, own regression pass).

**Risks:** financial report equivalence and audit compliance. Mitigate with golden-output comparisons and test-database runs.

**Acceptance:** 06 §6, with every change logged with numbers.

**Rollback:** each change is behind a single commit. Index migrations ship with `DROP INDEX CONCURRENTLY` down-scripts.

## Phase 5: Pilot module, parcel operations (L)

**Scope**

1. Waiting-pickup list → `ServerDataTable` with selection and row-open.
2. Parcel booking → FormWizard with ARRAY and CUSTOM customer lookup.
3. Parcel detail → `view` mode plus `RowActions`: handover, print, correction.
4. Folder structure brought to AGENTS.md shape for `src/features/operations/parcel` (`index.ts`, `hooks/`, `dialogs/`), splitting `parcel-processed-consignment-page.tsx` (870 lines) only if it is touched.

**Status (2026-11-12, uncommitted):**

- **Waiting for Pickup:** done on the web.
- **Parcel details:** the existing shared dialog is kept, since it already meets the detail standard; only its error state was aligned.
- **Booking (B-51):** done for layout and behaviour; the cards are not rebuilt as builder config.
  - **Baselines:** recorded on the testing database (`tests/baselines/parcel-booking/`).
  - **Changes:** the page moved to `FormPage` with a fixed action bar, a server-error banner and the unsaved-parcels prompt.
  - **Proof:** all four baselines were re-run and are identical.
  - **Not done, on purpose:** the ARRAY/CUSTOM builder rewrite and a Zod schema. The cards already validate every field inline with React Hook Form rules, and rebuilding them would duplicate those rules on the P0 booking flow for no user-visible gain.

**Booking (B-51) plan.** Prerequisites:

- a backend on a non-production database (the only local backend uses the live database);
- recorded "before" request bodies, receipt HTML and sticker HTML for 1 and 3 parcels, sender paid and unpaid.

Steps:

1. Add `useFormServerError`, the sticky `FormActionBar` and a Zod schema to the existing `useForm` in `use-parcel-create-form-workflow.ts`. The rules must be identical to today's checks; the schema adds no new rules.
2. Build the builder's ARRAY field (`useFieldArray`, stable keys, min one parcel) and a CUSTOM slot for the customer lookup.
3. Move `parcel-card-*` rendering to the builder one section at a time, diffing request bodies and receipt/sticker HTML after each.
4. Run the P0 #1 check on web and desktop print.

**Acceptance**

- P0 parcel checklist (09 §4) passes on web and desktop.
- API payloads identical.
- Receipts and stickers byte-identical HTML.
- Operator feedback from one branch in staging.

**Then:** feed lessons back into `shared/*` before any wider rollout. Next modules in order: cashier and reconciliation, inventory, procurement, reports.

## Phase 6: Quality and regression (M, continuous)

- Accessibility (axe plus a keyboard-only pass), security (Electron E-1…E-4, token storage D-6), responsive matrix, role-based walkthroughs, and the performance re-measure.

## Phase 7: Release and rollout (S per release)

- **Integration:** a PR from `feat/vipex-design-system-v2` to `main`, merged only on owner approval. It deploys through the **unchanged** `docker-deploy.yml` (dev on push to `main`). Production goes through the unchanged manual `docker-promote-production.yml` with an image tag, so rollback means promoting the previous tag.
- **Feature flag:** a `ui.v2Shell` company setting (existing company-modules or settings mechanism, verified at implementation) lets the shell and pilot screens be enabled per company or branch.
- **Desktop shell:** Electron changes ship separately via the `desktop` branch flow.

## Dependency graph

```
P0 ─► P1 ─► P2 ─┐
        └─► P3 ─┼─► P5 ─► P6 ─► P7
P0 ─► (staging) P4 ┘
Electron hardening (E-1..E-4) ─ independent, can start now on its own branch from main
```

## Effort summary [A]

| Phase     | Size | Calendar estimate                 |
| --------- | ---- | --------------------------------- |
| P1        | M–L  | 2–4 weeks                         |
| P2        | M    | 1.5–2 weeks                       |
| P3        | M    | 1.5–2 weeks                       |
| P4        | L    | 3–4 weeks (partly in parallel)    |
| P5        | L    | 3–4 weeks                         |
| P6        | M    | continuous, plus 1 week hardening |
| P7        | S    | 1 week per release                |
| **Total** |      | **≈ 12–16 weeks**                 |
