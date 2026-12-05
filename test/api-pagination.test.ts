import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  fetchGamePage,
  fetchGames,
  fetchReadiness,
  LIST_MAX_ITEMS,
  LIST_PAGE_SIZE,
} from "@/lib/api";
import type { GameRecord } from "@/lib/types";

function page<T>(items: T[], total?: number): Response {
  return new Response(JSON.stringify(items), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      ...(total === undefined ? {} : { "X-Total-Count": String(total) }),
    },
  });
}

function failure(status: number): Response {
  return new Response(JSON.stringify({ message: "nope" }), { status });
}

function game(index: number): GameRecord {
  return { id: `game-${index}` } as GameRecord;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchGames", () => {
  it("pages through results until X-Total-Count is satisfied", async () => {
    const calls: Array<{ limit: string | null; offset: string | null }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = new URL(String(input));
        const offset = url.searchParams.get("offset");
        calls.push({ limit: url.searchParams.get("limit"), offset });
        return offset === "0"
          ? page(Array.from({ length: LIST_PAGE_SIZE }, (_, i) => game(i)), LIST_PAGE_SIZE + 1)
          : page([game(LIST_PAGE_SIZE)], LIST_PAGE_SIZE + 1);
      }),
    );

    const games = await fetchGames();

    expect(games).toHaveLength(LIST_PAGE_SIZE + 1);
    expect(calls).toEqual([
      { limit: String(LIST_PAGE_SIZE), offset: "0" },
      { limit: String(LIST_PAGE_SIZE), offset: String(LIST_PAGE_SIZE) },
    ]);
  });

  it("does not request another page when the total count is reached", async () => {
    const fetchMock = vi.fn(async () =>
      page(Array.from({ length: LIST_PAGE_SIZE }, (_, i) => game(i)), LIST_PAGE_SIZE),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchGames()).resolves.toHaveLength(LIST_PAGE_SIZE);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("stops on a short page even without X-Total-Count", async () => {
    const fetchMock = vi.fn(async () => page([game(1)]));
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchGames()).resolves.toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("refuses to truncate silently when the cap is exceeded", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        page(
          Array.from({ length: LIST_PAGE_SIZE }, (_, i) => game(i)),
          LIST_MAX_ITEMS + LIST_PAGE_SIZE,
        ),
      ),
    );

    await expect(fetchGames()).rejects.toMatchObject({ status: 509 });
  });

  it("keeps the API status instead of calling every failure offline", async () => {
    const cases: Array<[number, string]> = [
      [404, "missing"],
      [429, "busy"],
      [500, "unavailable"],
      [503, "unavailable"],
    ];

    for (const [status, kind] of cases) {
      vi.stubGlobal("fetch", vi.fn(async () => failure(status)));
      await expect(fetchGamePage("game-1")).resolves.toEqual({ kind });
      vi.unstubAllGlobals();
    }

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("fetch failed");
      }),
    );
    await expect(fetchGamePage("game-1")).resolves.toEqual({ kind: "offline" });
  });

  it("uses the readiness probe, not the detailed health snapshot", async () => {
    let requested = "";
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      requested = String(input);
      return new Response(JSON.stringify({ status: "unavailable" }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchReadiness()).resolves.toEqual({ status: "unavailable" });
    expect(requested).toContain("/health/ready");

    vi.unstubAllGlobals();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ status: "unavailable" }), { status: 503 })),
    );
    await expect(fetchReadiness()).resolves.toEqual({ status: "unavailable" });
  });
});

describe("ApiError", () => {
  it("keeps status and path for callers that classify failures", () => {
    const error = new ApiError(503, "/games");
    expect(error.status).toBe(503);
    expect(error.path).toBe("/games");
  });
});
