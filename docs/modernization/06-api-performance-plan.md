# 06 — API Query and Performance Plan

> **Status:** planning document. Evidence first: no index, cache or financial-query change is made without a measured before and after from staging.

## 1. Data path

DB (Postgres via postgres.js, pool default 10, JIT off: `src/db/config.ts:20-35`)
→ Elysia `/v1`, with middleware order swagger, sentry, cors, requestId, rateLimit, logger, auditTrail, errorHandler (`src/server/app.ts:79-89`)
→ `{data, meta}` envelope
→ RTK Query (`src/services/api.ts`: `keepUnusedDataFor:120`, `refetchOnFocus:false`, GET dedup per user, 401 refresh-retry)
→ React render
→ interaction.

## 2. Confirmed findings [V]

| ID   | Layer      | Finding                                                                                | Evidence                                                                     |
| ---- | ---------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| P-01 | Middleware | Awaited audit insert on every authenticated request                                    | `audit-trail.ts:60-92`                                                       |
| P-02 | Middleware | JWT verified 3×; auth does a database lookup per request                               | `rate-limit.ts:31`, `plugins/auth.ts:43`, `audit-trail.ts:48`                |
| P-03 | Service    | Reporting aggregates in JavaScript over full row sets                                  | `reporting/service.ts:63-1437`                                               |
| P-04 | Service    | N+1 queries: procurement (triple nested), inventory, accounting, fleet, reconciliation | see 01 A-04/A-05                                                             |
| P-05 | Schema     | No `(company_id, created_at)` on `parcels`; 169 `ilike` with no trigram index          | `booking-parcels.ts:140-170`                                                 |
| P-06 | API        | Unbounded `/options`; frontend asks `pageSize:100–200` and `limit:500`                 | `stock-reservations-list-page.tsx:68`, `use-communication-events-data.ts:48` |
| P-07 | Client     | Polling at 3–5 s, regardless of tab focus                                              | `parcel-pickup-queue-board-page.tsx:47`, `momo-request-to-pay-panel.tsx:37`  |
| P-08 | Bundle     | CSS 1.21 MB, entry 893 kB, icons 438 kB, livekit 438 kB, `BarChart` 290 kB             | `build:web` baseline                                                         |
| P-09 | Client     | 438 lazy routes (good); no `manualChunks`                                              | `src/routes/generated.tsx`                                                   |
| P-10 | Cache      | Redis is used only for rate limits and sessions; no result caching                     | `src/server/services/cache/index.ts`                                         |

## 3. Baseline method (staging only; nothing run against production)

| Metric                    | How                                                                                                                                                            | Owner input needed              |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| API p50/p95/p99 per route | Aggregate the logger JSON `{method,path,status,ms}` (`src/server/middlewares/logger.ts:4-23`) from Loki over 7 days, grouped by normalized path                | Loki access (D-7)               |
| Query count per request   | Temporary postgres.js `debug` hook in **staging only**, counting statements per `x-request-id`                                                                 | Staging environment             |
| Query plans               | `EXPLAIN (ANALYZE, BUFFERS)` for: parcels list by branch and status sorted by `created_at`; parcel super-search (`ilike`); daily reconciliation; top 5 reports | Staging copy of production data |
| Bundle                    | `vite build` output plus `rollup-plugin-visualizer`, run locally (dev-only, not committed to scripts)                                                          | —                               |
| Route load / interaction  | Chrome performance trace of pickup board, booking form, waiting-pickup list; React Profiler commit times                                                       | —                               |
| Memory                    | Electron `process.getProcessMemoryInfo()` after a 30-minute operator session                                                                                   | Desktop test machine            |

Targets are set **after** these baselines. Provisional goals [A]:

- p95 for list endpoints under 300 ms;
- entry JS under 500 kB;
- CSS under 250 kB;
- no request issuing more than 10 queries.

## 4. Improvements, in order of risk

| Order | Change                                                                                                                                                     | Risk                         | Freshness and correctness guard                                                  |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- | -------------------------------------------------------------------------------- |
| 1     | **Bundle:** `manualChunks` for recharts, livekit and icons; drop unused style recipes; check lucide imports (per-icon or `optimizeDeps`)                   | Low                          | Visual regression on 10 screens                                                  |
| 2     | **Polling:** `skipPollingIfUnfocused: true`; keep the 5 s pickup board while visible                                                                       | Low                          | Pickup board still updates within 5 s while visible                              |
| 3     | **JWT single-verify:** one `derive` stores the claims; rate-limit and audit read from context                                                              | Low–Medium                   | Auth tests in `tests/server`                                                     |
| 4     | **Audit trail:** skip GET/HEAD/OPTIONS, _or_ keep them but write through a bounded in-memory queue flushed every second                                    | Medium; **compliance (D-3)** | Mutations stay synchronous if required for audit integrity                       |
| 5     | **Session lookup cache:** 30 s TTL keyed by session ID; invalidated on logout or revoke                                                                    | Medium                       | Revocation takes effect within 30 s, unless revoke deletes the key immediately   |
| 6     | **N+1 fixes** (procurement first) using `inArray` batch loads                                                                                              | Medium                       | Same outputs. Golden tests on goods receipt allocation run on the test database. |
| 7     | **Indexes** (`parcels(company_id, created_at DESC)`, possibly `pg_trgm` GIN on searched columns) via vetted SQL migrations, `CREATE INDEX CONCURRENTLY`    | Medium                       | Only when `EXPLAIN` shows a sequential scan; migration reviewed; never `db:push` |
| 8     | **Reports in SQL** (`GROUP BY` / window functions), one report at a time                                                                                   | High (financial)             | Old and new outputs compared on 30 days of staging data; must match to the cent  |
| 9     | **Options endpoints:** server search plus a limit of 50, async SELECT in FormWizard; RTK `keepUnusedDataFor: 600` for static lookups (branches, locations) | Low–Medium                   | Invalidated by the existing tags on mutation                                     |
| 10    | Redis result cache for dashboard aggregates only (TTL 60 s)                                                                                                | Medium                       | **Never** for parcel status, cashier, payments, stock or permissions             |

**No new query library.** RTK Query already provides deduplication, caching, tags and cancellation. Adding TanStack Query would duplicate it (rejected).

## 5. Data that must stay fresh

These must not be served from a stale cache:

- parcel status;
- cashier sessions and transactions;
- payments and MoMo;
- reconciliation;
- stock levels and reservations;
- permissions and role snapshots;
- handover OTPs.

RTK queries for these keep the default 120 s unused-data window, but **mutations must invalidate their tags**. Phase 4 adds a test per tag pair.

## 6. Acceptance

Every change ships with before and after numbers recorded in this document's §7 log. A change without a measured improvement is reverted.

## 7. Measurement log

| Date       | Change                                                                             | Before                                                                                                   | After                                                                                         | Env                                  |
| ---------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------ |
| 2026-11-12 | Baseline                                                                           | CSS 1,210.67 kB; entry JS 893.21 kB; 704 JS chunks; dist 9.0 MB                                          | —                                                                                             | local `build:web`                    |
| 2026-11-12 | B-11: style recipes loaded on demand (`src/shared/theme/style-recipes.ts`)         | main CSS 1,210.67 kB (104.88 kB gzip); all 5 recipes always loaded                                       | main CSS 180.86 kB (27.99 kB gzip); default first-load CSS about 408 kB (main + Mira + VIPEX) | local `build:web` and `vite preview` |
| 2026-11-12 | B-12: palette classes replaced with status tokens                                  | 298 palette-class matches in 47 files (53 in commented-out code, 49 in fixed-palette exemptions)         | 0 outside exemptions; main CSS size essentially unchanged                                     | local `build:web`                    |
| 2026-11-12 | B-14: lucide 1.72 and a named-icon registry (`src/components/ui/icon-registry.ts`) | icon chunk 438.49 kB (121.36 kB gzip); lucide 1.72 with the full `icons` map: 666.39 kB (172.38 kB gzip) | 15.87 kB (5.28 kB gzip); dist 8.7 MB                                                          | local `build:web`                    |
