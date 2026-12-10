# 09 — Testing and Release Strategy

> **Status:** planning document.

## 1. Protected pipeline (do not change)

| Workflow                        | Trigger                 | Commands relied on                                                                   | Output contract                                               |
| ------------------------------- | ----------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| `docker-deploy.yml`             | push to `main` / manual | Docker: `bun install --frozen-lockfile` → `routes:generate` → `build:web` → `start`  | `apps/web/dist`; image `kumateck/vipex_app:{sha}`; port 11000 |
| `docker-promote-production.yml` | manual (`image_tag`)    | pulls an existing image                                                              | port 11003                                                    |
| `desktop-release.yml`           | push to `desktop`       | `bun install`, `assets:sync`, `--cwd apps/desktop make:windows` / `make` (maker-zip) | `.vite/build/main.js`, NSIS installer, `latest.yml` to MinIO  |
| `desktop-windows-test.yml`      | manual                  | `bunx tsc -p apps/desktop/tsconfig.json --noEmit`, `make:windows:test`               | artifact                                                      |
| `mobile-apk.yml`                | push to `mobile`        | `bun install`, `assets:sync`, `gradlew assembleRelease`                              | APK and `latest.json`                                         |

All workflows use Bun `latest`.

**Verification before any phase merge:**

```bash
git diff origin/main --stat -- .github Dockerfile docker-compose.yml
```

This must be empty. For `package.json`, only the dependency lines may change; the `scripts` block must be identical:

```bash
git diff origin/main -- package.json apps/*/package.json | grep -E '^[+-]\s+"(dev|build|start|make|routes|assets|lint|typecheck|test)'
```

This must print nothing.

## 2. Gates (local; CI has no test job)

Run in this order. A fresh checkout needs `routes:generate` before typecheck (01 §3).

```bash
bun install --frozen-lockfile
```

```bash
bun run routes:generate && bun run lint && bun run typecheck
```

```bash
bun test ./src/features ./src/shared ./src/components
```

```bash
bun run build:web
```

```bash
bunx tsc -p apps/desktop/tsconfig.json --noEmit
```

Database suites (`src/server`, `tests/`) run with `TEST_DATABASE_URL` pointing at the **test** database only (`bun run test:prepush` / husky pre-push). Never point them at production.

**Known pre-existing failure** (01 §3): `use-call-center-assignment-columns.test.tsx:72`. Track it separately; do not skip it.

## 3. Test layers

| Layer                     | Tool                                                                                                                                      | Added in                |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| Unit (lib, hooks)         | `bun test`                                                                                                                                | all phases              |
| Component                 | `bun test` + `@testing-library/react` + happy-dom preload (dev deps; a new preload file referenced from a test-only `bunfig` section) [P] | Phase 2                 |
| Server / integration      | existing `tests/server` on the test database                                                                                              | Phase 4                 |
| Golden-output (financial) | old and new report/allocation outputs compared on staging data                                                                            | Phase 4                 |
| Visual                    | Screenshot diff of 20 key screens at 1366×768, light and dark (manual or Playwright run locally; **not added to CI**)                     | Phase 1, 5              |
| Accessibility             | axe-core in component tests plus a manual keyboard pass                                                                                   | Phase 6                 |
| Desktop                   | Windows test build via the existing `desktop:make:windows:test`; print, device and update smoke                                           | Phase 5–7               |
| Mobile                    | `bun run --cwd apps/mobile typecheck` after any root dependency change                                                                    | every dependency change |

If the `bunfig.toml` test preload would need changing, that is a test config, not a pipeline file, and it is allowed. It is still listed in the PR description.

## 4. P0 manual regression checklist (per phase touching UI)

1. Book a parcel (single and 3-parcel), sender paid and unpaid → receipt and sticker print (web print and desktop parallel print).
2. Dispatch consignment → in transit → receive at destination.
3. Waiting pickup → OTP verify → handover note → collected.
4. Home delivery address → dispatch → rider → delivered.
5. Receiver cashier payment; delivery reversal.
6. MoMo request-to-pay (sandbox) and status polling.
7. Daily cash reconciliation for one cashier session; totals match the pre-change run.
8. Role checks: cashier, branch manager, call centre and system admin see only their permitted navigation and actions (`docs/ROUTE_PERMISSION_MATRIX.md`).
9. Desktop: login, device registration, auto-update check, offline/failed-load page and retry.

The existing QA checklists in `docs/` (e.g. `RECONCILIATION`, `CUSTOMER_WALLET_CREDIT`, `MOBILE_QA_SMOKE`) are run for the modules each phase touches.

## 5. Keeping the branch current with `main`

- **Weekly**, and before every phase PR:

  ```bash
  git -C ../vipex_app-design-v2 fetch origin && git -C ../vipex_app-design-v2 merge origin/main
  ```

  Use merge, not rebase, so shared history is never rewritten and force-push is never needed.

- **Conflict rules**
  - Business logic, API and schema conflicts: **`main` wins**. Re-apply the modernization change on top.
  - Styling and markup conflicts in migrated files: keep the modernization version, then re-check that the hotfix's behaviour is present.
  - `bun.lock`: re-run `bun install` from the merged `package.json`; never hand-edit.
- After each merge, run the full §2 gates plus the P0 items touched by the incoming commits.
- Hotfixes always go to `main` through the normal process. They are never made in the modernization worktree.

## 6. Release and rollback

- **Release path:** PR to `main`, owner review, merge. The unchanged `docker-deploy.yml` deploys to dev (11000), followed by staging verification. Production uses the unchanged `docker-promote-production.yml` with the image tag.
- **Rollback:** promote the previous image tag. Database migrations in this programme are additive only (indexes), with down-scripts.
- **Progressive rollout:** a `ui.v2Shell` flag per company or branch (Phase 7). Pilot one branch for one week before enabling for everyone.
- **Monitoring:** Sentry error rate, logger p95 per route (Loki), and audit-log volume after the P-01 change. Compare the 7 days before and after.
