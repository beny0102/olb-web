export const SCORE_BASE_PATH = "/score";
export const SCORE_SW_PATH = "/score/sw.js";
/**
 * Static install metadata. `lang` in the manifest is the deployment default
 * (`es`); per-request document language still comes from the `lang` attribute
 * in `src/app/layout.tsx`. Translating install metadata would require one
 * manifest per locale, which this single-league scorer does not have.
 */
export const SCORE_MANIFEST_PATH = "/score/manifest.webmanifest";
export const SCORE_ICON_PATH = "/score/icon.svg";

export const SCORE_CACHE_VERSION = "v5";

/** DOM event used by the registration component to update the status badge. */
export const SCORE_SW_EVENT = "olb-score-sw";

/**
 * Worker messages. `public/score/sw.js` is plain JavaScript with no imports,
 * so it repeats these literals; `test/scorer/service-worker.test.ts` parses
 * both files and fails when they drift.
 */
export const SCORE_SW_SKIP_WAITING = "SKIP_WAITING";
export const SCORE_SW_CACHE_GAME = "CACHE_GAME";

/** Message the worker posts when an offline navigation fell back to the shell. */
export const SCORE_OFFLINE_SHELL_EVENT = "olb-score-offline-shell";

/**
 * Cache entry the worker writes before serving the shell. A message alone is
 * lost when the page has not mounted its listener yet, so the notice also
 * consumes this marker on startup.
 */
export const SCORE_OFFLINE_SHELL_MARKER = "/score/__offline-shell";

/** Versioned cache name shared by the worker, the status badge and tests. */
export function scoreCacheName(version: string = SCORE_CACHE_VERSION): string {
  return `olb-score-shell-${version}`;
}

export const SCORE_CACHE_NAME = scoreCacheName();

/** Path of a single game inside the scorer. */
export function scoreGamePath(gameId: string): string {
  return `${SCORE_BASE_PATH}/${gameId}`;
}

/** The two navigations a started game needs to reopen offline. */
export function scoreGameRoutes(gameId: string): string[] {
  return [scoreGamePath(gameId), `${scoreGamePath(gameId)}/score`];
}

/**
 * Asks the active worker to precache both game routes. Called when the scorer
 * opens or starts a game while online; offline it is a no-op.
 */
export function cacheScoreGameRoutes(gameId: string): void {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
  if (navigator.onLine === false) return;
  void navigator.serviceWorker.ready
    .then((registration) => {
      registration.active?.postMessage({
        type: SCORE_SW_CACHE_GAME,
        paths: scoreGameRoutes(gameId),
      });
    })
    .catch(() => undefined);
}

/**
 * True only for the score area. Keeps `/scoreboard`, `/admin` and portal
 * routes out of the worker's scope checks.
 */
export function isScorePath(pathname: string): boolean {
  return pathname === SCORE_BASE_PATH || pathname.startsWith(`${SCORE_BASE_PATH}/`);
}
