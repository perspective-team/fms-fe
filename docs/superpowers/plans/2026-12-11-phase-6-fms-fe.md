# Phase 6: fms-fe Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A standalone Next.js front end (`fms-fe`) that looks and behaves exactly like the `perspective-fms` web app, but gets every byte of data from the Go backend `fms-be`, then is refactored so `.tsx` files only render and all logic lives in hooks.

**Architecture:** Copy `perspective-fms/apps/web` plus `packages/domain` and `packages/shared` into a pnpm workspace, prove it builds unchanged, record an e2e and screenshot baseline against the old app, then cut the server side: delete `app/api`, `src/server` and `packages/db`, send browser `/api/*` (including SSE) to `fms-be` through a same-origin proxy, and let server components call `fms-be` with the user's cookie. The existing Playwright suite, run against `fms-be`, must match the baseline. Only then is each page refactored to `features/<domain>/{api.ts,hooks/use-*.ts,components/*.tsx}`.

**Tech Stack:** Node 24, pnpm workspaces, Next.js 16.4 App Router, React 19.3, TanStack Query 5, Zustand 5, Tailwind v4, MapLibre 5, ECharts 6, Zod 4, Biome, Vitest + Testing Library, Playwright, `openapi-typescript` + `openapi-fetch` (new, approved by Abel 11 Dec).

**Spec:** `../fms-be/docs/DESIGN.md` (section 10, Phase 6 row; "No mixed backends"), `../fms-be/docs/PLAN.md`, `../perspective-fms/CLAUDE.md` (UI rules), chat decisions of 11 Dec (6A to 6F, hooks split, copy not rewrite).

## Global Constraints

- Sources: web app from `perspective-fms` `main` (`1b7ae31`); API contract from `fms-be/docs/api/openapi.json` (168 handlers).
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
2. SSE through the proxy: events must arrive unbuffered and reconnect after `fms-be` restarts (old behaviour `retry: 3000`). Test in Task 8 (`curl -N` sees `: ping` within 20 s; e2e live map moves).
3. `fms-be` down or slow at page load: server components must render the error page, not hang. `serverApi()` gets a 10 s timeout. Test in Task 6.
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
- [ ] Dockerfile: multi-stage, standalone output, non-root user, `HEALTHCHECK` on `/login`, port 3000.
- [ ] Run `docker build -f apps/web/Dockerfile .` Expected: image builds.
- [ ] Commit, push branch, open PR. **Gate 6A:** CI green on the PR.

## Phase 6B: Baseline from the old app

### Task 3: Record e2e and screenshot baseline

**Files:**
- Create: `e2e/visual/pages.spec.ts`, `docs/e2e-baseline.md`, `baseline/screens/` (git-ignored PNGs, manifest committed)

**Interfaces:**
- Produces: `e2e/visual/pages.spec.ts` that, for each route in `lib/nav.ts` plus `/tablet` and `/units/<first unit id>`, waits for network idle, masks the map canvas and clocks, and saves `<route>.png` to `SCREENS_DIR`.

- [ ] Run the existing suite against the old demo, twice: `BASE_URL=http://localhost:3200 pnpm e2e`. Record per spec: pass, fail, flaky (differs between runs).
- [ ] Run `SCREENS_DIR=baseline/screens BASE_URL=http://localhost:3200 pnpm exec playwright test e2e/visual`.
- [ ] Write `docs/e2e-baseline.md`: table spec, run 1, run 2, verdict. **Gate 6B:** table complete; flaky specs named.
- [ ] Commit `test: e2e and screenshot baseline from perspective-fms`.

## Phase 6C: Cut the server side

### Task 4: Typed API client

**Files:**
- Create: `apps/web/src/lib/api/schema.d.ts` (generated), `apps/web/src/lib/api/client.ts`, `apps/web/src/lib/api/client.test.ts`, `scripts/gen-api.mjs`
- Modify: root `package.json` (`gen:api`, `gen:api:check`)

**Interfaces:**
- Produces: `api` = `createClient<paths>({ baseUrl: '' })` from `openapi-fetch`; `unwrap<T>(r: { data?: { data: T }; error?: ApiError; response: Response }): T` that throws `ApiError { status: number; code: string; message: string }`; on status 401 it calls `onUnauthorized()` (redirect to `/login`, or `/tablet` under `/tablet`).

- [ ] Test: `unwrap` returns `data.data` on 200; throws `ApiError` with `code: 'NOT_FOUND'`, `status: 404` and the server message on `{ error: { code, message } }`; calls `onUnauthorized` once on 401.
- [ ] Run `pnpm test client` and see it fail, implement, see it pass.
- [ ] `gen-api.mjs` reads `FMS_BE_OPENAPI` (default `../fms-be/docs/api/openapi.json`) and writes `schema.d.ts`; `gen:api:check` fails when the file would change.
- [ ] Commit `feat(api): typed client from fms-be openapi`.

### Task 5: Server-side fetch for server components

**Files:**
- Create: `apps/web/src/lib/api/server.ts`, `apps/web/src/lib/env.ts`, `apps/web/src/lib/i18n/server.ts`

**Interfaces:**
- Produces: `serverApi()` returning an `openapi-fetch` client with `baseUrl = env().FMS_API_URL`, forwarding the incoming `cookie` and `accept-language` headers from `next/headers`, `AbortSignal.timeout(10_000)`; `env()` with `FMS_API_URL` (required), `DEMO_PANEL_ENABLED` (boolean); `pageTitle()` and server `tr()` moved from `@/server/i18n` unchanged in behaviour (language from `fms_lang` cookie).

- [ ] Test: `env()` throws a clear message when `FMS_API_URL` is missing; `pageTitle('Alert Center')` returns the English title when cookie `fms_lang=en`.
- [ ] Implement, `pnpm test`, commit `feat(api): server fetch with cookie forwarding`.

### Task 6: Replace every server import in pages and components

**Files (each `@/server/*` import outside `app/api` and `src/server`, 17 import sites on 11 Dec):**
- Modify: `app/(app)/layout.tsx` (session, access, shift schedule, display time zone, site now, env), `app/(app)/units/[id]/page.tsx` (units service, repository, controller, history, unit tabs), `app/layout.tsx`, `app/page.tsx`, `app/tablet/page.tsx`, `app/not-found.tsx`, every `app/(app)/**/page.tsx` using `pageTitle`, `proxy.ts`, components importing types from `*.service.ts` (dispatch, corrective-actions, overlay, basemap, dxf-import)

**Mapping (decided):**

| Old import                                 | New source                                                                                                                                       |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `currentUser()`                            | `GET /api/auth/me` via `serverApi()`; 401 → `redirect('/login')`                                                                                 |
| `getRoleAccess()`                          | `GET /api/access`                                                                                                                                |
| `syncShiftSchedule()` + `siteNow()`        | `GET /api/site/shift-schedule`                                                                                                                   |
| `syncDisplayTimeZone()`                    | `GET /api/settings` (display time zone field)                                                                                                    |
| `loadSiteConfig().site.name`               | `GET /api/settings/site-profile`                                                                                                                 |
| units service/repository/history/unit-tabs | `GET /api/units/{id}` and its tab endpoints (`/history`, `/fuel`, `/maintenance`, `/performance`, `/safety`, `/track`); not found → `notFound()` |
| types from `*.service.ts`                  | `components['schemas'][...]` from `schema.d.ts`, or the existing type in `@fms/shared`                                                           |
| `@/server/i18n`                            | `@/lib/i18n/server`                                                                                                                              |
| `@/server/env`                             | `@/lib/env`                                                                                                                                      |

- [ ] Layout fetches in parallel (`Promise.all`). `fms-be` unreachable → throw so `app/error.tsx` renders (Review Focus 3). Add a test for the layout data loader (`loadShellData()` in `app/(app)/shell-data.ts`): 401 → redirect, 500 → throws.
- [ ] Run `pnpm typecheck`. Expected: no errors with `src/server` still present.
- [ ] Commit `refactor(web): pages read data from fms-be`.

### Task 7: Delete the server side, proxy `/api`

**Files:**
- Delete: `apps/web/src/app/api/**`, `apps/web/src/server/**`, `packages/db/**`
- Modify: `apps/web/package.json` (drop `@fms/db`, `ioredis`, `iron-session`, `bcryptjs`, `pino`, `exceljs`, `dxf-parser`, `server-only` where no longer imported), `apps/web/next.config.ts`, `packages/shared` (drop `redis.ts`, `runtime.ts` if only the server used them)

- [ ] `next.config.ts`: `rewrites()` sends `/api/:path*` to `${process.env.FMS_API_URL}/api/:path*`; `compress: false` so SSE is not buffered. Env read at server start, not inlined (Review Focus 5).
- [ ] Run `pnpm check && pnpm build`. Grep `@/server`, `@fms/db`, `postgres`, `ioredis` in `apps/web/src`: zero hits. **Gate 6C:** both true.
- [ ] Commit `feat(web): remove api routes and server modules, proxy /api to fms-be`.

## Phase 6D: Login and live data

### Task 8: Auth gate, 401 handling, SSE through the proxy

**Files:**
- Modify: `apps/web/src/proxy.ts`, `apps/web/src/lib/live/connector.tsx` (or wherever `EventSource` is opened), the tablet stream hook

- [ ] `proxy.ts`: without `fms_session` cookie on control room routes → `/login`; without `fms_tablet` on tablet routes → tablet login. Cookie presence only; validity is checked by `/api/auth/me` in the layout.
- [ ] Every `EventSource` error after a 401 response triggers `onUnauthorized()` (Review Focus 1).
- [ ] Verify SSE: `curl -N -b fms_session=<token> localhost:3000/api/stream` shows the snapshot event at once and `: ping` within 20 s. If the Next rewrite buffers, replace it for `/api/stream` and `/api/tablet/stream` with a streaming pass-through in `proxy.ts` and document why.
- [ ] Production note in `README.md`: in deploy, a reverse proxy (Caddy) sends `/api/*` straight to `fms-be` and `/` to `fms-fe`, same origin; the Next rewrite is the dev and fallback path.
- [ ] **Gate 6D:** login works, live map moves, tablet receives its stream, session expiry sends to login.
- [ ] Commit `feat(web): auth gate and live stream via fms-be`.

### Task 9: e2e stack against fms-be

**Files:**
- Modify: `Makefile`, `e2e/db.ts`, `playwright.config.ts`, root `package.json` (devDependency `postgres` for e2e cleanup only)

- [ ] `make e2e-stack`: needs `make dev` running in `../fms-be`; starts the old simulator image (`ghcr.io/perspective-team/perspective-fms-simulator`) with `DATABASE_URL` and `REDIS_URL` pointing at fms-be Postgres 5442 and Redis 6390, Demo Panel on; starts `pnpm dev` with `FMS_API_URL=http://127.0.0.1:4000`.
- [ ] `e2e/db.ts`: same cleanup SQL, own `postgres` client from `E2E_DATABASE_URL` (fms-be database). Refuses hosts other than `127.0.0.1`/`localhost`.
- [ ] Run `pnpm e2e e2e/smoke.spec.ts`. Expected: pass.
- [ ] Commit `test(e2e): run suite against fms-be`.

## Phase 6E: Compare with the baseline

### Task 10: Full suite and screenshots against fms-be

**Files:**
- Modify: `docs/e2e-baseline.md` (add fms-be columns), `e2e/visual/compare.mjs` (side-by-side HTML report `output/visual/report.html` with pixel diff per page)

- [ ] Run the full suite twice against fms-be. Every spec that passed in the baseline must pass; flaky ones must pass at least once in three runs.
- [ ] Screenshots of fms-be; `compare.mjs` lists pages with more than 0.5% changed pixels outside masks.
- [ ] Each difference: FE bug → fix here; `fms-be` bug → issue in `perspective-team/fms-be` with steps, and the gate waits for the fix.
- [ ] **Gate 6E:** baseline table matches, visual report has no unexplained difference, Abel looks at the report.
- [ ] Commit, PR, merge after review.

## Phase 6F: View and logic split

### Task 11: Structure rule and lint guard

**Files:**
- Create: `apps/web/src/features/README.md` (the pattern), `apps/web/src/test/render-hook.tsx` (QueryClient wrapper for hook tests)
- Modify: `biome.json` (override for `apps/web/src/components/**` and `apps/web/src/app/**`: `noRestrictedImports` for `@tanstack/react-query`, `@/lib/api/client`), root `package.json` (`@testing-library/react`, `jsdom`)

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
