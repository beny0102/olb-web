# Browser end-to-end tests

Playwright, Chromium only. The suite runs the production build (`next build` +
`next start`) and never needs a real backend:

- `e2e/support/mock-api.mjs` is a tiny Node server for the server-rendered
  portal pages (Playwright cannot intercept server-side `fetch`).
- `e2e/support/api-mock.ts` intercepts the browser API origin with
  `page.route`; tests use fixture data from `e2e/support/fixtures.ts`.
- `e2e/support/fixtures.ts` seeds IndexedDB with a started game, and
  `.github/workflows` runs the same suite in CI.

```sh
npm run test:e2e          # builds if needed, starts both servers
E2E_SKIP_BUILD=1 npm run test:e2e   # reuse an existing E2E build
npm run test:e2e:report   # last HTML report
```

The build must use `NEXT_PUBLIC_API_URL=http://api.olb.test` and
`API_URL=http://127.0.0.1:4311`; `playwright.config.ts` already wires those
values when it starts the app. Screenshots are written to
`test-results/screenshots/` and are intentionally not committed.

## Service worker update prompt

A real waiting service worker is not reproducible on the same app origin
inside Playwright without a second controlled deployment. The test verifies
that `/score/sw.js` is registered with scope `/score`, then dispatches the
`olb-score-sw` `update-ready` event to exercise the prompt component (and its
`Actualizar` action) directly. The worker itself is covered by static review
and by the registration assertion; the waiting-state transition is documented
as the remaining gap.

## CSP

`src/proxy.ts` issues a nonce per document. `e2e/csp.spec.ts` listens for
`securitypolicyviolation` on the portal, scorer and admin pages and fails on
any report. Two concessions are intentional and documented in the policy:

- `script-src 'unsafe-eval'` because `@olb/contract` compiles Ajv validators
  at runtime with `new Function`.
- `style-src 'unsafe-inline'` because a canvas component writes an inline style
  attribute, which a nonce cannot authorize.
