# olb-web

Public game viewer for **Open League Baseball** — scoreboard, event log and a 3D
pitch view for leagues that do not have a Hawk-Eye budget.

Status: **pre-alpha**. The viewer is real, the admin console and setup flow are
in place, and the offline scorer is served from `/score`; the pitch trajectory
is synthetic until `olb-vision` ships calibrated tracks.

## What it does

| Route | What you get |
| --- | --- |
| `/` | League portal: official ticker, four score cards, featured game with linescore and telemetry rail, competition slate, day ledger and the patrimony band. Every value comes from `olb-api`; missing domains stay empty. |
| `/games/[id]` | Scoreboard, count, bases, event log and pitch viewer, streamed over SSE with a 3 s polling fallback |
| `/teams/[slug]` | Club page: record, next/live/last game, roster and the `data-team` theme scope |
| `/stats` | Standings and season leaders folded from full games |
| `/admin` | Scoped catalog, roster and transfer administration |
| `/admin/users` | User, membership and unlock administration |
| `/setup` | One-time bootstrap for a deployment without users |
| `/score` | Offline-first scorekeeper home: local and league games, export/import |
| `/score/new` | Start a local game |
| `/score/[id]` | Pre-game setup for a league or local game: lineups, pitcher, rules |
| `/score/[id]/score` | The scoring surface |
| `/score/[id]/verify` | Finished-log verification |
| `/demo` | Fully static game replayed from an embedded event log, no backend |

- Markers are folded from the append-only event log by the API; this app only
  renders `GameState` and `Event` values that match
  [`olb-contract`](https://github.com/beny0102/olb-contract).
- The 3D scene is a client-only island (`dynamic(..., { ssr: false })`). It
  renders the strike zone, plate, mound and a synthetic pitch from release to
  plate using contract coordinates (+x to first, +y to center, +z up).
- Unknown event types are ignored safely, so the viewer keeps working when the
  contract adds fields.

## Stack

Next.js 16 (App Router) · React 19 · React Three Fiber 9 · three.js · Tailwind
CSS 4 · TypeScript strict. No UI kit, no state library.

The homepage and public pages live in the `(portal)` route group with the light
portal shell. The score routes reuse the same light `portal-shell` and add the
`ScorerShell` chrome; they never render the portal header or footer. Semantic
tokens live in `src/theme/tokens.css`, with league overrides in
`src/theme/leagues/metropolitana.css`. Components use `bg-surface`, `text-ink`,
`border-line` and `font-display`; no raw hex values live in components. WebGL
cannot read CSS variables, so the pitch palette is mirrored in
`src/theme/palette.ts`; `test/theme-palette.test.ts` fails when it drifts from
`tokens.css`.

## Languages

The UI defaults to Spanish and offers English through the header language
selector. `olb_locale` (`es` or `en`) is a cookie, so route names and scorer
links stay locale-neutral. Server components use `getI18n()`; client components
use `useI18n()`. Copy lives in `src/lib/i18n/messages/` (`common`, `portal`,
`scorer`, `admin`).

Every user-facing string must exist in both catalogs. `test/i18n-core.test.ts`
checks key parity, empty values and interpolation placeholders;
`test/i18n-usage.test.ts` checks literal `t("...")` calls against the catalogs.
The cookie approach and its SEO trade-off are documented in
[ADR 0012](https://github.com/beny0102/olb/blob/main/docs/adr/0012-i18n-cookie-catalog.md).

## Design system

The league portal follows [`DESIGN.md`](DESIGN.md) — **Heritage Athletic Governance**:
chalk surfaces, sovereign navy bands, competition crimson, Barlow Condensed display and
Hanken Grotesk body, square corners and structural rules instead of shadows. `DESIGN.md`
is the source of truth for any UI change; `src/theme/tokens.css` holds the semantic values.
League and club rebrands are documented in [`THEMING.md`](THEMING.md).

The header keeps the league name visible: the contract-version and
open-record badges render only from the `2xl` breakpoint upward. Below `2xl`
they are hidden, and below `lg` the navigation moves to its own row.

## Quick start

The app consumes two sibling repositories:

```text
olb/
├── olb-contract/
├── olb-api/
└── olb-web/
```

```bash
# 1. API on :3001 with the in-memory store
cd ../olb-api
npm install
PORT=3001 node dist/main.js   # or: npm run dev

# 2. Viewer on :3000
cd ../olb-web
npm install
API_URL=http://localhost:3001 NEXT_PUBLIC_API_URL=http://localhost:3001 npm run dev
```

Open <http://localhost:3000>. Without a backend, open `/demo`.

To seed a game:

```bash
curl -s -X POST http://localhost:3001/games \
  -H 'content-type: application/json' \
  -d '{"homeTeam":"Marlins","awayTeam":"Tiburones"}'
```

## Environment

| Variable | Used by | Default | Purpose |
| --- | --- | --- | --- |
| `API_URL` | server components, proxy CSP | `http://localhost:3001` | API base URL inside the network |
| `NEXT_PUBLIC_API_URL` | browser requests, proxy CSP | `http://localhost:3001` | Public API origin, inlined at build time; required when the app is served over HTTPS |
| `NEXT_PUBLIC_VIEWER_URL` | scorer links | empty | Public viewer origin; empty keeps links on the scorer origin |
| `NEXT_PUBLIC_TIME_ZONE` | server-rendered dates | `America/Mexico_City` | IANA time zone that keeps SSR and hydration text equal |

`NEXT_PUBLIC_*` values are inlined at build time. In Docker, `API_URL` points at
the service name and `NEXT_PUBLIC_API_URL` must be reachable from the browser.
Without `NEXT_PUBLIC_API_URL`, the scorer only falls back to
`http://<current-host>:3001` on an HTTP page; an HTTPS page stops with a
configuration error instead of issuing a mixed-content request.

## Data flow

```text
olb-api /games/:id/state ──► server render ──► LiveGame
olb-api /games/:id/events ──► initial feed
        every 3 s ─────────► delta by fromSeq ──► merged by event id
```

While the tab is hidden the 3-second poll skips its network request; a
visibility change triggers one immediate read when SSE is not open. The timer
itself keeps running. The score and count always come from the API projection;
the viewer never re-folds events on the live path.

## Admin

The portal is also the league operator's console. Both pages call the API
through `NEXT_PUBLIC_API_URL`; no admin data is rendered on the server.

### Setup at `/setup`

A fresh deployment has no users. `/setup` creates the organization, its first
`active` user and the `org_admin` membership in one call. It asks for the setup
token, which the API takes from `SETUP_TOKEN` or writes to
`olb-api/deploy/.setup-token` (mode `0600`) on first boot. The page reports the
API's `409` once a user exists, so it cannot be replayed. The equivalent CLI
lives in `olb-api` (`npm run setup`).

### Console at `/admin`

Without a stored session, `/admin` shows the login form (`POST /auth/login` with
email and password). The Bearer token and identity stay in `localStorage`; the
console only opens for a caller holding `org_admin`.

- **Catalog**: create and edit seasons, competitions, teams, team seasons and
  players, and create games for the selected competition. Player names stay
  private on the public site until an admin records guardian consent; the same
  row can revoke it. Deleting a player with confirmation removes the identity
  and roster rows.
- **Roster**: edit a team season's roster by hand or paste a CSV, one player per
  line as `firstName,lastName,jersey,position`. Imports support a preview,
  reject repeated names, and can replace the existing roster. Jersey and
  position may be empty.
- **Export/import**: download an `olb.league/1` bundle for one season or the
  whole league, and re-import one with a preview and conflict report. The bundle
  format is documented in the API README.
- **Users** at `/admin/users`: create users, change name, email, status and
  password, and grant or revoke organization, competition and team-season
  memberships.
- **Checklist**: the onboarding panel tracks the minimum viable league —
  season, competition, team seasons, rosters, games and additional users — and
  links to the page that fixes each missing item.

The identities created by `seed:league` are listed in the API README; their
passwords come from the `SEED_*_PASSWORD` variables and are never built in.

## Scorer at `/score`

The scorer now lives inside this app, under `/score`. The old standalone
`olb-scorer` (port `3002`) is retired and kept only at tag `v0.1.0-legacy` for
exporting drafts created before the cutover.

- `/score` lists the games in this browser, the games already prepared from the
  league and, for an anonymous device, the scheduled games the API exposes.
  Local games can be exported to JSON and imported back here.
- `/score/new` starts a local game; `/score/[id]` is pre-game setup (teams,
  lineups, pitcher, rules); `/score/[id]/score` is the scoring surface; and
  `/score/[id]/verify` checks the finished log.
- The login form reuses the admin session: both consoles read and write the
  `olb.admin.token` key in `localStorage`.
- The score routes are a PWA (`/score` manifest and service worker): the shell
  loads offline and queued local games stay editable without connection.

## Development

```bash
npm run lint
npm run typecheck
npm test              # Vitest: unit and component logic
npm run test:coverage # Vitest with the coverage floors in vitest.config.ts
npm run test:e2e      # Playwright, production build, mocked API
npm run build
```

Commits need a DCO sign-off: use `git commit -s`; CI checks it.

Tests cover the portal and viewer against the contract (`isEvent`), the admin
and setup clients, the demo fold, the synthetic pitch geometry, and the scorer
under `test/scorer/`: fold, scoring, lineup, rules, finish, sync, recovery,
proposals and local-game transfer. Coverage floors sit near the current
baseline (lines 29, statements 29, functions 30, branches 28), so new code
cannot silently reduce it.

`npm run test:e2e` builds and serves the app, then drives Chromium. No real
backend is needed: `e2e/support/mock-api.mjs` answers server-rendered requests
and `e2e/support/api-mock.ts` intercepts the browser origin with fixtures. See
[`e2e/README.md`](e2e/README.md).

`src/proxy.ts` issues a nonce per document and enforces the CSP;
`e2e/csp.spec.ts` fails on any `securitypolicyviolation` across the portal,
scorer and admin pages. Two concessions are deliberate and documented in the
policy: `script-src 'unsafe-eval'` because `@olb/contract` compiles Ajv
validators at runtime with `new Function`, and `style-src 'unsafe-inline'`
because a canvas component sets an inline style attribute that a nonce cannot
authorize.

## What is not here yet

- WebSocket transport with snapshot + delta. Polling plus SSE is the accepted
  Phase 1 transport (ADR 0010); the deployment already provides Redis fan-out
  and the Caddy gateway.
- Real tracks: `olb-vision` is a scaffold, so no calibrated tracks exist yet.
- Cloudflare Workers deployment from ADR 0001, wired once there is something
  worth deploying.
- Player profiles and career pages. Season stats and standings exist at
  `/stats`; a league game's box score now includes per-player batting and
  pitching lines, but there is no player history beyond the current season.
- Self-service privacy controls and video retention. The Phase 1 baseline is an
  admin-managed name consent; players and guardians cannot log in yet.

## Related

- [olb](https://github.com/beny0102/olb) — whitepaper and architecture
- [olb-contract](https://github.com/beny0102/olb-contract) — schemas and codegen
- [olb-api](https://github.com/beny0102/olb-api) — event log and projection

## License

Apache-2.0. Contributions use DCO sign-off and Conventional Commits.
