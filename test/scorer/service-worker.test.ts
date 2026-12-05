import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  SCORE_CACHE_VERSION,
  SCORE_OFFLINE_SHELL_MARKER,
  SCORE_OFFLINE_SHELL_EVENT,
  SCORE_SW_CACHE_GAME,
  SCORE_SW_SKIP_WAITING,
  scoreCacheName,
  scoreGameRoutes,
} from "@/lib/score";

const worker = readFileSync(
  join(process.cwd(), "public/score/sw.js"),
  "utf8",
);

function stringConstant(name: string): string {
  const match = worker.match(new RegExp(`const ${name} = "([^"]+)";`));
  if (!match) throw new Error(`missing ${name} in public/score/sw.js`);
  return match[1]!;
}

describe("service worker constants", () => {
  it("matches the TypeScript source of truth", () => {
    expect(stringConstant("CACHE_VERSION")).toBe(SCORE_CACHE_VERSION);
    expect(stringConstant("OFFLINE_SHELL_MARKER")).toBe(
      SCORE_OFFLINE_SHELL_MARKER,
    );
    expect(stringConstant("OFFLINE_SHELL_MESSAGE")).toBe(
      SCORE_OFFLINE_SHELL_EVENT,
    );
    expect(stringConstant("SKIP_WAITING")).toBe(SCORE_SW_SKIP_WAITING);
    expect(stringConstant("CACHE_GAME")).toBe(SCORE_SW_CACHE_GAME);
    expect(worker).toContain("olb-score-shell-${CACHE_VERSION}");
    expect(scoreCacheName()).toBe(`olb-score-shell-${SCORE_CACHE_VERSION}`);
  });

  it("does not activate a new worker without the user's prompt", () => {
    const install = worker.slice(
      worker.indexOf('addEventListener("install"'),
      worker.indexOf('addEventListener("activate"'),
    );
    expect(install).not.toContain("self.skipWaiting()");
    expect(worker).toContain("if (data.type === SKIP_WAITING)");
    expect(worker).toContain("self.skipWaiting()");
  });

  it("caches only score routes on request", () => {
    expect(worker).toContain("data.type === CACHE_GAME");
    expect(worker).toContain('path === "/score" || path.startsWith("/score/")');
    expect(worker).toContain("isGameRoute(url.pathname)");
    expect(worker).toContain("cache.put(request, response.clone())");
  });

  it("only marks the shell when a game route was never cached", () => {
    const offline = worker.slice(
      worker.indexOf("async function offlineNavigation"),
      worker.indexOf('self.addEventListener("fetch"'),
    );
    const cachedBranch = offline.indexOf("if (cached)");
    const marker = offline.indexOf("cache.put(OFFLINE_SHELL_MARKER");
    expect(cachedBranch).toBeGreaterThan(-1);
    expect(marker).toBeGreaterThan(cachedBranch);
    expect(offline.slice(cachedBranch, marker)).not.toContain(
      "OFFLINE_SHELL_MARKER",
    );
    expect(offline).toContain(".catch(() => undefined)");
  });

  it("documents why Background Sync is omitted", () => {
    expect(worker).toContain("Background Sync is intentionally not used");
  });
});

describe("game routes", () => {
  it("lists setup and scoring navigations", () => {
    expect(scoreGameRoutes("game-1")).toEqual([
      "/score/game-1",
      "/score/game-1/score",
    ]);
  });
});
