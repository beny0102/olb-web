# Changelog

All notable changes to this repository are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html). The coordinated
candidate tag is `v0.1.0-rc.4`; `package.json` keeps the `0.1.0` application
version.

## [0.1.0-rc.4] - 2026-12-05

This candidate folds the 2026-12-04 hardening phases into the Phase 1 viewer,
league portal, admin console and offline scorer at `/score`. It pins contract
`v0.4.0` and requires API `v0.1.0-rc.4`. Read the
[release note](https://github.com/beny0102/olb-whitepaper/blob/main/docs/release-notes/v0.1.0-rc.4.md)
before upgrading an existing deployment.

### Added

- Offline scorer hardening: IndexedDB v2 with versioned migrations, a durable
  outbox, terminal failure records with 2 s to 60 s backoff that honours
  `Retry-After`, Web Locks plus a BroadcastChannel fallback for one writing tab,
  remote-event catch-up before the first local write, and explicit offline-data
  clearing on logout.
- Service worker v5 with precached visited game routes, an explicit update
  prompt and the existing offline shell. Background Sync is not implemented:
  the worker has neither the auth token nor the fold.
- Failed-event panel with retry and local-only discard. Discard writes a void
  amendment locally and never uploads it; later pending events remain queued.
- Viewer catch-up pagination and SSE retry, with a 3-second polling fallback
  when the stream is capped or unavailable.
- Shared `@olb/contract/domain` fold, rules, finish eligibility, lineup logic
  and linescore for the scorer, viewer and demo. `game.start` now sends team
  descriptors and rules.
- Lineups of 9 to 12 batters, a rules card at setup and correct closure of
  seven-inning, shortened and mercy games.
- Admin privacy controls for roster names, consent, guardian erasure, event
  redaction and privacy-preserving export/import.
- Per-player box score in the public viewer and league portal.
- Spanish and English catalogs with a cookie-selected locale; self-hosted
  Barlow and Hanken webfonts; installable PWA PNG and maskable icons.
- Enforced nonce-based Content Security Policy and additional security
  headers, an explicit environment contract, session-expiry UX and a Node 24
  image.
- Playwright Chromium suite with a mocked API for the scorer, portal, CSP,
  accessibility smoke and screenshots at 1280 and 390 widths.
- CI on `main`, pull requests and `v*` tags, with lint, typecheck, coverage,
  dependency audit, build and Playwright jobs.

### Changed

- **Breaking (operator): Node 24 is required** for local development, CI and
  the container image.
- **Breaking (operator): the web image needs explicit `API_URL` and
  `NEXT_PUBLIC_API_URL` values.** `NEXT_PUBLIC_API_URL` is inlined at build
  time and is required when the app is served over HTTPS; the old
  same-host HTTP fallback is gone, so mixed content cannot silently point the
  scorer at the wrong API.
- **Breaking (operator): the CSP is enforced.** Pages get a per-request nonce;
  custom scripts, styles or third-party embeds must fit that policy.
- **Breaking (operator): the API defaults to port 3001 and enforces bounded
  responses.** The viewer follows pagination and uses `X-Total-Count`; a
  reverse proxy must preserve those headers.
- **Breaking (user-visible): sessions slide for 24 hours with a 7-day absolute
  maximum.** An expired session returns to login without discarding local
  games.
- Scoring UI, admin console and portal were split into feature modules; the
  scoring page, admin console, users console and catalog lists are no longer
  monoliths.
- The portal header keeps the league name visible at 1280 px and hides the
  contract/record badges below the `2xl` breakpoint.
- API failures are classified by machine-readable `code` where available;
  setup and admin pages distinguish 429/503 from offline.

### Fixed

- The `/score` route stayed read-only after league setup until a reload.
- Concurrent syncs could post the same event twice; the API now returns the
  stored event, and the scorer serializes syncs per game.
- The failed-events panel showed sequence zero and offered no retry.
- A final local game attempted unnecessary remote reads.
- The final card linked to `/score` instead of the public game page.
- Built-in demo credentials were still advertised in the UI.
- Expanded lineups could share the designated-hitter slot.
- The monotonic clock could step past the five-minute skew ceiling.
- Portal pages treated every API failure as missing data; the league layer now
  distinguishes a missing game from a degraded API.
- Accessibility fixes include labelled roster CSV input, dialog focus traps,
  Escape handling and a logout guard.
- Service-worker updates, storage persistence and redaction search refresh now
  behave after navigation and background changes.

### Security

- Nonce-based CSP and security headers; private featured-game headlines are
  muted; redacted free text is localized without exposing the original.
- Twelve-character password policy enforced in forms; bearer tokens stay in
  `localStorage` for now (ADR 0018 records the pending HttpOnly cookie
  decision).
- Logout asks before discarding local games and clears offline data
  explicitly; an HTTPS page never falls back to an HTTP API.
- No remote font or asset fetch at build or runtime.

### Removed

- Built-in demo credentials and the stale Workers deployment roadmap.
- Dead scorer helpers, unused imports and the client-side local-store status
  path.

## [0.1.0-rc.3] - 2026-11-23

Fixed the standalone container layout and ignored stale live-game states.

## [0.1.0-rc.2] - 2026-11-23

Dependency-only candidate: Vitest 5.1.1.

## [0.1.0-rc.1] - 2026-11-23

First release candidate: public viewer, league portal, offline scorer, admin
privacy controls and per-player box score.

[0.1.0-rc.4]: https://github.com/beny0102/olb-web/compare/v0.1.0-rc.3...v0.1.0-rc.4
[0.1.0-rc.3]: https://github.com/beny0102/olb-web/compare/v0.1.0-rc.2...v0.1.0-rc.3
[0.1.0-rc.2]: https://github.com/beny0102/olb-web/compare/v0.1.0-rc.1...v0.1.0-rc.2
[0.1.0-rc.1]: https://github.com/beny0102/olb-web/releases/tag/v0.1.0-rc.1
