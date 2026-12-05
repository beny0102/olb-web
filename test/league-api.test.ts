import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchLeagueGame } from "../src/lib/league-api";

function response(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchLeagueGame", () => {
  it("returns the detail on a successful read", async () => {
    const detail = { game: { id: "g1" }, summary: null };
    vi.stubGlobal("fetch", vi.fn(async () => response(detail)));

    await expect(fetchLeagueGame("g1")).resolves.toEqual({
      kind: "found",
      detail,
    });
  });

  it("maps a 404 to missing so the caller may use the legacy viewer", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => response({ message: "not found" }, 404)));

    await expect(fetchLeagueGame("missing")).resolves.toEqual({ kind: "missing" });
  });

  it.each([500, 502, 503])("reports a %i as degraded instead of missing", async (status) => {
    vi.stubGlobal("fetch", vi.fn(async () => response({ message: "boom" }, status)));

    await expect(fetchLeagueGame("g1")).resolves.toEqual({
      kind: "degraded",
      status,
    });
  });

  it("reports a network failure as degraded with status 0", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("connection refused");
      }),
    );

    await expect(fetchLeagueGame("g1")).resolves.toEqual({
      kind: "degraded",
      status: 0,
    });
  });
});
