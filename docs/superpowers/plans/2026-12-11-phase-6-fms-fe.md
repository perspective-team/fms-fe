# Phase 6: fms-fe Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A standalone Next.js front end (`fms-fe`) that looks and behaves exactly like the `perspective-fms` web app, but gets every byte of data from the Go backend `fms-be`, then is refactored so `.tsx` files only render and all logic lives in hooks.

**Architecture:** Copy `perspective-fms/apps/web` plus `packages/domain` and `packages/shared` into a pnpm workspace, prove it builds unchanged, record an e2e and screenshot baseline against the old app, then cut the server side: delete `app/api`, `src/server` and `packages/db`, send browser `/api/*` (including SSE) to `fms-be` through a same-origin proxy, and let server components call `fms-be` with the user's cookie. The existing Playwright suite, run against `fms-be`, must match the baseline. Only then is each page refactored to `features/<domain>/{api.ts,hooks/use-*.ts,components/*.tsx}`.

**Tech Stack:** Node 24, pnpm workspaces, Next.js 16.4 App Router, React 19.3, TanStack Query 5, Zustand 5, Tailwind v4, MapLibre 5, ECharts 6, Zod 4, Biome, Vitest + Testing Library, Playwright, `openapi-typescript` (types only, run through `pnpm dlx` with TypeScript 5 because it does not support TypeScript 7; `openapi-fetch` dropped, the existing `api()` helper stays; 11 Dec).

**Spec:** `../fms-be/docs/DESIGN.md` (section 10, Phase 6 row; "No mixed backends"), `../fms-be/docs/PLAN.md`, `../perspective-fms/CLAUDE.md` (UI rules), chat decisions of 11 Dec (6A to 6F, hooks split, copy not rewrite).

## Global Constraints

- Sources: web app from `perspective-fms` `main` (`1b7ae31`, front end caught up to `2258cc9e` on 25 Dec and to `6c092b59` on 30 Dec, see [2026-12-30-catchup-6c092b5.md](2026-12-30-catchup-6c092b5.md)); API contract from `fms-be/docs/api/openapi.json` (172 old handlers at `2258cc9e` plus the new `GET /api/ui/context`; 168 when this plan was written).
- Same look and behaviour as the old app: no UI change in 6A to 6E. Refactor only in 6F.
- No mixed backends: `fms-fe` never talks to the old Next backend or to Postgres/Redis at runtime. Only `fms-be`.
- fms-be dev ports: api `127.0.0.1:4000`, Postgres `127.0.0.1:5442`, Redis `127.0.0.1:6390`. Old demo: web 3200, Postgres 5433, Redis 6380. Do not stop or restart the old demo stack.
- Session cookies: `fms_session` (control room), `fms_tablet` (tablet), `fms_lang` (language). Values are opaque tokens from `fms-be`; the FE never decodes them.
- UI rules from `perspective-fms/CLAUDE.md` stay: tokens only (no hex in components), `tr()` / `localized()` with `lib/i18n/en.ts`, no em dash or en dash, loading/empty/error state on every data view, map max 20 fps, Zustand selectors.
- Shell rules for every agent: use Read/Grep/Glob for reading, Edit/Write for changes, one simple shell command per call, no `$(...)`, no loops, no `rm -rf`.
- Commits: conventional commits in English, no Claude attribution lines. Branch per phase (`feat/6a-foundation` ...), PR to `main`, assignee `marcoabelz`.
- `pnpm check` (typecheck + lint + test) green before every commit.

## Review Focus

1. Session expired while a page is open: every `/api` 401 must send the user to `/login` (control room) or the tablet login, never leave a blank or half-filled screen. Test in Task 8.
2. SSE through the proxy: events must arrive unbuffered and reconnect after `fms-be` restarts (old behaviour `retry: 3000`). Test in Task 8 (`curl -N` sees `: ping` within 20 s, fms-be sends one every 15 s; e2e live map moves).
3. `fms-be` down or slow at page load: server components must render the error page, not hang. `serverGet()` (`lib/server/fms-api.ts`) gets a 10 s timeout. Test: `lib/server/ui-context.test.ts`.
4. Excel and file downloads (reports, attendance export) and multipart uploads (basemap, DXF, fleet import, operator photo) through the proxy: headers `content-disposition` and body size limits preserved. Covered by e2e `reports`, `site-map-import`; add an assert on the download file name in Task 10 if missing.
5. Tablet on another device over LAN: `fms-fe` must reach `fms-be` by `FMS_API_URL`, not `localhost` baked at build time. Test in Task 7 (env read at runtime, not inlined).

---

## Phase 6A: Foundation

### Task 1: Workspace copy that builds unchanged

**Files:**
- Create: `package.json`, `pnpm-workspace.yaml`, `biome.json`, `tsconfig.base.json`, `.gitignore`, `.nvmrc`, `.env.example`, `Makefile`, `vitest.config.ts`, `playwright.config.ts`
- Create (copy): `apps/web/**`, `packages/domain/**`, `packages/shared/**`, `packages/db/**` (temporary, deleted in Task 7), `e2e/**`, the `data/` files `apps/web/scripts/sync-assets.mjs` reads
- Create: `CLAUDE.md` (+ `AGENTS.md` symlink), `README.md`

**Interfaces:**
- Produces: workspace packages `@fms/web`, `@fms/domain`, `@fms/shared`; root scripts `dev`, `build`, `check`, `typecheck`, `lint`, `test`, `e2e`.

- [ ] Copy the files from `perspective-fms` at `1b7ae31` with `git archive` (no `node_modules`, no `.next`, no `.env`). Root `package.json` keeps only the scripts above.
- [ ] `CLAUDE.md`: project purpose, link to this plan, commands, the Global Constraints above, and the 6F rule (".tsx renders only; data and logic in `features/<domain>/hooks/use-*.ts`").
- [ ] Run `pnpm install && pnpm check && pnpm build`. Expected: all green, same test count as the old repo for these packages.
- [ ] Commit `chore: copy web app, domain and shared from perspective-fms`.

### Task 2: CI and Docker image

**Files:**
- Create: `.github/workflows/ci.yml`, `apps/web/Dockerfile`, `.dockerignore`
- Modify: `apps/web/next.config.ts` (add `output: 'standalone'` if absent)

- [ ] `ci.yml`: on PR and push to `main`, Node 24, pnpm cache, `pnpm check`, `pnpm build`, `docker build`.
- [ ] Dockerfile: multi-stage, standalone output, non-root user, `HEALTHCHECK` on `:3200/login`, port 3200 (`PORT=3200`, `EXPOSE 3200`).
- [ ] Run `docker build -f apps/web/Dockerfile .` Expected: image builds.
- [ ] Commit, push branch, open PR. **Gate 6A:** CI green on the PR.

## Phase 6B: Baseline from the old app

### Task 3: Record e2e and screenshot baseline

**Files:**
- Create: `e2e/visual/pages.spec.ts`, `docs/e2e-baseline.md`, `baseline/screens/` (git-ignored PNGs, manifest committed)

**Interfaces:**
- Produces: `e2e/visual/pages.spec.ts` that, for each route in `lib/nav.ts` plus `/tablet` and `/units/<first unit id>`, waits for network idle, masks the map canvas and clocks, and saves `<route>.png` to `SCREENS_DIR`.

- [x] Run the existing suite against the old demo, twice: `E2E_DATABASE_URL=postgres://fms:fms_dev_pw@127.0.0.1:5433/fms?sslmode=disable BASE_URL=http://localhost:3200 pnpm e2e` (cleanup in `e2e/db.ts` defaults to the fms-be database, so the old one must be named). Record per spec: pass, fail, flaky (differs between runs).
- [x] Run `SCREENS_DIR=baseline/screens BASE_URL=http://localhost:3200 pnpm exec playwright test e2e/visual`. (As built 27 Dec: fixed page list, unit DT-101, pinned clock, shots in git-ignored `output/visual/{old,new}` without a manifest, old app from its Docker image; steps in [`docs/e2e-baseline.md`](../../e2e-baseline.md).)
- [x] Write [`docs/e2e-baseline.md`](../../e2e-baseline.md) (run 1 and run 2 done, 12 Dec): table spec, run 1, run 2, verdict. **Gate 6B:** table complete; flaky specs named.
- [ ] Commit `test: e2e and screenshot baseline from perspective-fms`.

## Phase 6C: Cut the server side

### Task 4: API types (done 11 Dec, as built)

**Files:**
- Create: `apps/web/src/lib/api-schema.d.ts` (generated by `pnpm gen:api` from `FMS_BE_OPENAPI`, default `../fms-be/docs/api/openapi.json`), `apps/web/src/lib/api-types.ts`
- Modify: root `package.json` (`gen:api`)

**Interfaces:**
- Produces: `ApiGet<P>` / `ApiPost<P>` (the `data` of a 200 answer). Response types the UI imported from server modules (unit tabs, history, summary, assign, basemaps, overlays, corrective actions, DXF preview) are copied from the old backend for now: the generated schema is looser (plain `string`, nullable arrays, some `unknown`). Moving them to `ApiGet` is part of 6F. The browser keeps the existing `api()` helper in `lib/api.ts` (no `openapi-fetch`); 401 handling is Task 8.

- [x] `pnpm gen:api` writes the schema; typecheck green with `lib/api-types.ts`.

### Task 5: Server-side fetch for server components (done 11 Dec, as built)

**Files:**
- Create: `apps/web/src/lib/server/fms-api.ts`, `apps/web/src/lib/server/env.ts`, `apps/web/src/lib/server/ui-context.ts`, `apps/web/src/lib/server/ui-context.test.ts`; move `src/server/i18n.ts` to `apps/web/src/lib/server/i18n.ts`
- fms-be: `GET /api/ui/context` (PR #35): profile, site zone, active brand id, shift schedule, and the session (user, menu keys, home) of the request

**Interfaces:**
- Produces: `serverGet<T>(path)` (fetch on `env().FMS_API_URL`, forwards `cookie` and `accept-language`, `AbortSignal.timeout(10_000)`, throws on non-2xx); `env()` with `FMS_API_URL` (required), `DEMO_PANEL_ENABLED`; `uiContext()` (once per request, also sets profile, zones and schedule in the format helpers), `currentKeys()`, `accessMapOf(session)`.

- [x] Tests: `accessMapOf` grants only the role's keys; `serverGet` forwards headers and throws on HTTP 500.

### Task 6: Replace every server import in pages and components

**Files (each `@/server/*` import outside `app/api` and `src/server`, 17 import sites on 11 Dec):**
- Modify: `app/(app)/layout.tsx` (reads `uiContext()`, one call to `GET /api/ui/context`, for session, access, shift schedule and site time zone; plus env), `app/(app)/units/[id]/page.tsx` (units service, repository, controller, history, unit tabs), `app/layout.tsx`, `app/page.tsx`, `app/tablet/page.tsx`, `app/not-found.tsx`, every `app/(app)/**/page.tsx` using `pageTitle`, `proxy.ts`, components importing types from `*.service.ts` (dispatch, corrective-actions, overlay, basemap, dxf-import)

**Mapping (decided):**

| Old import                                 | New source                                                                                                                                                                                                           |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `currentUser()`                            | `uiContext()` (`GET /api/ui/context`, fms-be PR #35): `session` null → `redirect('/login')`                                                                                                                          |
| `getRoleAccess()`                          | `uiContext().session.access` + `accessMapOf()` (`/api/access` needs the `access` key, so not usable for every role)                                                                                                  |
| `syncShiftSchedule()` + `siteNow()`        | `uiContext().shiftSchedule` (already trimmed by fms-be)                                                                                                                                                              |
| `syncDisplayTimeZone()`                    | removed on 25 Dec with the old app's display zone choice: every time uses `uiContext().siteTimeZone`                                                                                                                 |
| `brandLite()`, `brandIcons()`              | `lib/server/brand.ts` (25 Dec): `data/brands/<id>/brand.json` through `loadBrand()`, brand id from `uiContext().brand`; image files from fms-be `GET /api/brand/<file>`                                              |
| static `/map/*` site files                 | fms-be `GET /api/map/site/<file>` (25 Dec); `sync-assets.mjs` still copies all of `data/site` except `preview.jpg` to `public/map`, but the web only reads the glyphs from there                                     |
| `loadSiteConfig().site.name`               | unchanged: `loadSiteConfig()` reads `data/master` of the profile set by `uiContext()` (`/api/settings/site-profile` is developer only)                                                                               |
| units service/repository/history/unit-tabs | `serverGet("/api/units")` for the active check (only active units are listed); tabs keep their client endpoints (`/history`, `/fuel`, `/maintenance`, `/performance`, `/safety`, `/track`); not found → `notFound()` |
| types from `*.service.ts`                  | `lib/api-types.ts`, or the existing type in `@fms/shared` (P2H types in `components/tablet/types.ts`)                                                                                                                |
| `@/server/i18n`                            | `@/lib/server/i18n`                                                                                                                                                                                                  |
| `@/server/env`                             | `@/lib/server/env`                                                                                                                                                                                                   |

- [x] Layout reads `uiContext()` (one call to `GET /api/ui/context`); no session → `redirect('/login')`, fms-be down or non-2xx → throws so `app/error.tsx` renders (Review Focus 3). Test: `lib/server/ui-context.test.ts` (HTTP 500 throws).
- [x] Run `pnpm typecheck`. Expected: no errors.
- [x] Commit (as built, together with Task 7 in `81ccea7` `feat(web): read all data from fms-be, remove api routes and server modules`).

### Task 7: Delete the server side, proxy `/api`

**Files:**
- Delete: `apps/web/src/app/api/**`, `apps/web/src/server/**`, `packages/db/**`
- Modify: `apps/web/package.json` (drop `@fms/db`, `ioredis`, `iron-session`, `bcryptjs`, `pino`, `exceljs`, `dxf-parser`, `server-only` where no longer imported), `apps/web/next.config.ts`, `packages/shared` (drop `redis.ts`, `runtime.ts` if only the server used them)

- [x] `proxy.ts` rewrites `/api/*` to `FMS_API_URL` per request (not `rewrites()` in `next.config.ts`, which is frozen at build time; Review Focus 5); `next.config.ts` sets `compress: false` so SSE is not buffered.
- [x] Run `pnpm check && pnpm build`. Grep `@/server`, `@fms/db`, `postgres`, `ioredis` in `apps/web/src`: zero hits. **Gate 6C:** both true. (`packages/shared` `redis.ts`, `runtime.ts` and `ioredis` removed 20 Dec.)
- [x] Commit (as built: `81ccea7`, proxy and auth gate in `b007b0d`).

## Phase 6D: Login and live data

### Task 8: Auth gate, 401 handling, SSE through the proxy

**Files:**
- Modify: `apps/web/src/proxy.ts`, `apps/web/src/lib/live/connector.tsx` (or wherever `EventSource` is opened), the tablet stream hook

- [x] `proxy.ts`: without `fms_session` cookie on control room routes → `/login`; without `fms_tablet` on tablet routes → tablet login. Cookie presence only; validity is checked with `GET /api/ui/context` (in `proxy.ts` for pages, and in the layout). As built: `/tablet` is one page that shows its own login screen on 401 (unchanged from the old app), so `proxy.ts` leaves it public.
- [x] Every `EventSource` error after a 401 response triggers `onUnauthorized()` (Review Focus 1). As built: `lib/live/connector.tsx` and the tablet stream already did this. fms-be checks the control room session only when the stream opens (12 Dec: an open stream stayed up 100 s after logout), so `api()` now sends any control room 401 to `/login?next=` (`loginRedirect`, unit test + e2e `smoke.spec.ts` "sesi dicabut").
- [x] Verify SSE: `curl -N` through `:3300/api/stream` gets `retry: 3000` and the snapshot after 0.02 s, `: ping` within 20 s (fms-be sends one every 15 s), `kpi` within 25 s. The rewrite does not buffer; no pass-through needed.
- [x] Production note in `README.md`: in deploy, a reverse proxy (Caddy) sends `/api/*` straight to `fms-be` and `/` to `fms-fe`, same origin; the Next rewrite is the dev and fallback path.
- [x] **Gate 6D (12 Dec):** `smoke.spec.ts` 9/9 against fms-be + old simulator from source (live map moves), `tablet-guidance` + `shift-end` 5/5 (tablet stream), revoked session goes to login.
- [ ] Commit `feat(web): auth gate and live stream via fms-be`.

### Task 9: e2e stack against fms-be

**Files:**
- Modify: `Makefile`, `e2e/db.ts`, `playwright.config.ts`, root `package.json` (devDependency `postgres` for e2e cleanup only)

- [x] `make e2e-stack`: needs `make dev` running in `../fms-be`; starts the old simulator image (`ghcr.io/perspective-team/perspective-fms-simulator`) with `DATABASE_URL` and `REDIS_URL` pointing at fms-be Postgres 5442 and Redis 6390, Demo Panel on; starts `pnpm dev` with `FMS_API_URL=http://127.0.0.1:4000`.
- [x] `e2e/db.ts`: same cleanup SQL, own `postgres` client from `E2E_DATABASE_URL` (fms-be database). Refuses hosts other than `127.0.0.1`/`localhost`.
- [x] Run `pnpm e2e e2e/smoke.spec.ts`. Expected: pass. (12 Dec: 9/9, simulator from source because the GHCR simulator image is not on the laptop. `fleet-setting.spec.ts` fails: fms-be parity is pinned to old `09a6923`, 10 backend commits behind `1b7ae31`, e.g. `/api/fleets/setting` still sends `loaders` instead of `fronts`.)
- [ ] Commit `test(e2e): run suite against fms-be`.

## Phase 6E: Compare with the baseline

### Task 10: Full suite and screenshots against fms-be

**Files:**
- Modify: `docs/e2e-baseline.md` (add fms-be columns), `e2e/visual/compare.mjs` (side-by-side HTML report `output/visual/report.html` with pixel diff per page)

- [x] Run the full suite twice against fms-be. Every spec that passed in the baseline must pass; flaky ones must pass at least once in three runs.
- [x] Screenshots of fms-be; `compare.mjs` lists pages with more than 0.5% changed pixels outside masks.
- [x] Each difference: FE bug → fix here; `fms-be` bug → issue in `perspective-team/fms-be` with steps, and the gate waits for the fix.
- [ ] **Gate 6E:** baseline table matches, visual report has no unexplained difference, Abel looks at the report.
- [ ] Commit, PR, merge after review.

## Phase 6F: View and logic split

### Task 11: Structure rule and lint guard

**Files:**
- Create: `apps/web/src/features/README.md` (the pattern), `apps/web/src/test/render-hook.tsx` (QueryClient wrapper for hook tests)
- Modify: `biome.json` (override for `apps/web/src/components/**` and `apps/web/src/app/**`: `noRestrictedImports` for `@tanstack/react-query`, `@/lib/api`), root `package.json` (`@testing-library/react`, `jsdom`)

**Pattern (decided):**

```text
src/features/<domain>/
  api.ts                    # query keys + fetch functions using `api`
  hooks/use-<thing>.ts      # all data, derived numbers, handlers; returns plain values
  hooks/use-<thing>.test.ts
  components/<thing>.tsx    # render only: props or one hook call, no fetch, no useQuery
src/app/(app)/<route>/page.tsx  # composes feature components
```

- [ ] Guard starts as a warning, becomes an error per domain once that domain is migrated (override list grows in each task below).
- [ ] Commit `chore(web): feature folder pattern and lint guard`.

### Task 12 to 22: One domain per task

Domains, in order of risk (smallest first): access, activity, attendance, shifts, operators, master, alerts + breakdowns, chat, reports, units + playback, dispatch + live + map, site + geofences, tablet.

Each task:
- [ ] Move components to `features/<domain>/components`, move every `useQuery`, `useMutation`, `fetch`, derived calculation and event handler into `features/<domain>/hooks/use-*.ts`.
- [ ] One hook test per hook with non-trivial logic (derived numbers, filters, optimistic updates), using `render-hook.tsx` and a mocked `api`.
- [ ] Flip the lint guard to error for this domain.
- [ ] Run `pnpm check` and the e2e specs for this domain. Expected: same result as Gate 6E.
- [ ] Commit `refactor(<domain>): split view and logic`.

**Gate 6F:** lint guard is an error everywhere, `pnpm check` green, full e2e matches Gate 6E, visual report unchanged.

---

## Out of scope (Phase 7 or later)

Load test, backup, server runbook, Caddy config, error tracking service (needs Abel's OK for an external service), React Compiler.
