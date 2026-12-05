import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  apiBase,
  apiErrorLabel,
  createGame,
  createProposal,
  fetchJson,
  getGame,
  getGameState,
  listGameEvents,
  listGames,
  listProposals,
  messageForStatus,
  resolveProposal,
  toLocalGame,
  type ApiGame,
  type Proposal,
} from "../../src/lib/scorer/api";
import { gameStart } from "../../src/lib/scorer/events";
import { DEFAULT_RULES, normalizeRules } from "../../src/lib/scorer/rules";

const game: ApiGame = {
  id: "0192f3a2-0100-7000-8000-000000000002",
  homeTeam: "Tiburones",
  awayTeam: "Marlins",
  scheduledStart: "2027-04-10T23:00:00.000Z",
  venue: "Estadio Centenario",
  createdAt: "2026-11-04T15:11:58.892Z",
  lastSeq: 0,
};

const unknownEvent = {
  contract: "olb.event/1",
  id: "0192f3a2-0200-7000-8000-000000000001",
  gameId: game.id,
  seq: 5,
  occurredAt: "2026-11-04T15:11:58.892Z",
  recordedAt: "2026-11-04T15:11:58.892Z",
  source: "human",
  actor: { kind: "service", id: "test" },
  type: "pitch_clock",
  payload: { seconds: 12 },
};

function response(
  body: unknown,
  status = 200,
  headers: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });
}

function fetchMock(handler: () => Response | Promise<Response>) {
  return vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => handler());
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("apiBase", () => {
  it("falls back to the local API in Node", () => {
    expect(apiBase()).toBe("http://localhost:3001");
  });

  it("falls back to port 3001 on the current host over HTTP", () => {
    vi.stubGlobal("window", {
      location: { hostname: "192.168.1.20", protocol: "http:" },
    });

    expect(apiBase()).toBe("http://192.168.1.20:3001");
  });

  it("refuses the HTTP fallback on an HTTPS page", () => {
    vi.stubGlobal("window", {
      location: { hostname: "score.olb.example", protocol: "https:" },
    });

    expect(() => apiBase()).toThrow(/NEXT_PUBLIC_API_URL/);
  });

  it("uses a configured origin on an HTTPS page", () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.olb.example/");
    vi.stubGlobal("window", {
      location: { hostname: "score.olb.example", protocol: "https:" },
    });

    expect(apiBase()).toBe("https://api.olb.example");
  });

  it("turns the HTTPS configuration gap into a localized ApiError", async () => {
    vi.stubGlobal("window", {
      location: { hostname: "score.olb.example", protocol: "https:" },
    });
    const mock = vi.fn();
    vi.stubGlobal("fetch", mock);

    await expect(fetchJson("/games")).rejects.toMatchObject({
      name: "ApiError",
      status: 0,
      code: "config",
      message:
        "La aplicación se sirve por HTTPS y no tiene configurada la URL de la API. Define NEXT_PUBLIC_API_URL con su origen HTTPS.",
    });
    expect(mock).not.toHaveBeenCalled();
  });
});

describe("fetchJson", () => {
  it("sends JSON and returns the parsed body", async () => {
    const mock = fetchMock(() => response({ ok: true }));
    vi.stubGlobal("fetch", mock);

    const body = await fetchJson<{ ok: boolean }>("/health");

    expect(body).toEqual({ ok: true });
    const [url, init] = mock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://localhost:3001/health");
    expect(init.headers).toMatchObject({ "content-type": "application/json" });
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("turns 409 into a Spanish ApiError", async () => {
    vi.stubGlobal("fetch", fetchMock(() => response({ message: "conflict" }, 409)));

    await expect(fetchJson("/games")).rejects.toMatchObject({
      name: "ApiError",
      status: 409,
      message: "Ese juego ya existe o ya tiene eventos.",
    });
  });

  it("keeps Retry-After from a 429", async () => {
    vi.stubGlobal(
      "fetch",
      fetchMock(() =>
        response({ message: "too many requests" }, 429, {
          "retry-after": "12",
        }),
      ),
    );

    await expect(fetchJson("/games")).rejects.toMatchObject({
      name: "ApiError",
      status: 429,
      code: "rateLimited",
      retryAfterMs: 12_000,
      message: "El servidor limitó las solicitudes. Inténtalo de nuevo en 12 s.",
    });
  });

  it("turns 500 into a Spanish ApiError", async () => {
    vi.stubGlobal("fetch", fetchMock(() => response({ message: "boom" }, 500)));

    await expect(fetchJson("/games")).rejects.toMatchObject({
      name: "ApiError",
      status: 500,
      message: "El servidor tuvo un problema. Inténtalo de nuevo.",
    });
  });

  it("explains the 403 of a legacy game without an organization", async () => {
    vi.stubGlobal(
      "fetch",
      fetchMock(() =>
        response(
          { message: "legacy game has no organization; organization admin required" },
          403,
        ),
      ),
    );

    await expect(fetchJson(`/games/${game.id}/events`, { method: "POST" })).rejects.toMatchObject({
      name: "ApiError",
      status: 403,
      code: "legacy",
      message:
        "Este juego antiguo no tiene organización. Un operador debe asignarla antes de anotar.",
    });
  });

  it("keeps the machine-readable code and prefers it over the message", async () => {
    vi.stubGlobal(
      "fetch",
      fetchMock(() =>
        response(
          { statusCode: 409, message: "conflict occurred", code: "event_id_conflict" },
          409,
        ),
      ),
    );

    await expect(fetchJson(`/games/${game.id}/events`, { method: "POST" })).rejects.toMatchObject({
      name: "ApiError",
      status: 409,
      code: "eventGame",
      serverCode: "event_id_conflict",
      serverMessage: "conflict occurred",
    });
  });

  it("reports a network failure as status 0", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );

    await expect(fetchJson("/games")).rejects.toMatchObject({
      name: "ApiError",
      status: 0,
      message: "No pudimos conectar con el servidor. Revisa tu conexión.",
    });
  });

  it("keeps the ApiError instance for the caller", async () => {
    vi.stubGlobal("fetch", fetchMock(() => response({}, 404)));

    const error = await fetchJson("/games/missing").catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(404);
  });
});

describe("messageForStatus", () => {
  it.each([
    ["event_id_conflict", "eventGame"],
    ["game_already_started", "started"],
    ["game_terminal", "terminal"],
    ["proposal_changed", "proposalChanged"],
    ["game_finish_conflict", "finalScore"],
    ["game_end_score_mismatch", "finalScore"],
    ["game_identity_locked", "started"],
    ["legacy_game_unclaimed", "legacy"],
    ["game_not_found", "notFound"],
    ["import_conflict", "conflict"],
    ["amendment_target_other_game", "invalid"],
    ["setup_unavailable", "unavailable"],
  ] as const)("maps the server code %s to %s", (serverCode, code) => {
    expect(messageForStatus(409, "message that would not match", 0, serverCode).code).toBe(
      code,
    );
  });

  it("ignores an unknown server code and falls back to the message matching", () => {
    expect(
      messageForStatus(409, "game already started; it is live", 0, "not_a_known_code"),
    ).toMatchObject({ code: "started" });
  });

  it.each([
    [400, "", "invalid"],
    [401, "", "session"],
    [403, "", "forbidden"],
    [404, "", "notFound"],
    [413, "", "tooLarge"],
    [503, "", "unavailable"],
    [500, "", "server"],
  ])("maps %i to %s", (status, detail, code) => {
    expect(messageForStatus(status, detail).code).toBe(code);
  });

  it.each([
    ["event id belongs to another game", "eventGame"],
    ["game already started; it is live", "started"],
    ["game is already final", "terminal"],
    ["game is already forfeit", "terminal"],
    ["proposal changed while it was being resolved; retry", "proposalChanged"],
    ["finalScore does not match the folded score", "finalScore"],
  ])("discriminates the 409 detail %s", (detail, code) => {
    expect(messageForStatus(409, detail).code).toBe(code);
  });

  it("maps the legacy 403 detail before the generic forbidden case", () => {
    expect(
      messageForStatus(
        403,
        "legacy game has no organization; organization admin required",
      ),
    ).toMatchObject({
      code: "legacy",
      message:
        "Este juego antiguo no tiene organización. Un operador debe asignarla antes de anotar.",
    });
  });

  it("falls back to the generic 409 when the detail is unknown", () => {
    expect(messageForStatus(409, "conflict")).toEqual({
      message: "Ese juego ya existe o ya tiene eventos.",
      code: "conflict",
    });
  });

  it("uses Retry-After seconds in the 429 message", () => {
    expect(messageForStatus(429, "", 30_000).message).toContain("30 s");
    expect(messageForStatus(429).message).toContain("más tarde");
  });

  it("picks the localized rate-limit label with and without Retry-After", () => {
    const withRetry = new ApiError(429, "rate limited", "rateLimited", {
      retryAfterMs: 30_000,
    });
    const withoutRetry = new ApiError(429, "rate limited", "rateLimited");
    const t = (key: string, values?: Record<string, string | number>) =>
      `${key}:${values?.seconds ?? ""}`;

    expect(apiErrorLabel(withRetry, t)).toBe(
      "scorer.api.error.rateLimited:30",
    );
    expect(apiErrorLabel(withoutRetry, t)).toBe(
      "scorer.api.error.rateLimitedLater:0",
    );
  });
});

describe("game endpoints", () => {
  it("lists games", async () => {
    const mock = fetchMock(() => response([game]));
    vi.stubGlobal("fetch", mock);

    await expect(listGames()).resolves.toEqual([game]);
    expect(mock.mock.calls[0]?.[0]).toBe("http://localhost:3001/games");
  });

  it("gets one game and its state", async () => {
    const mock = fetchMock(() => response(game));
    vi.stubGlobal("fetch", mock);

    await expect(getGame(game.id)).resolves.toEqual(game);
    expect(mock.mock.calls[0]?.[0]).toBe(
      `http://localhost:3001/games/${game.id}`,
    );

    const stateMock = fetchMock(() =>
      response({
        status: "scheduled",
        inning: 1,
        half: "top",
        outs: 0,
        count: { balls: 0, strikes: 0 },
        bases: { first: null, second: null, third: null },
        score: { home: 0, away: 0 },
        battingTeam: "away",
        lastSeq: 0,
      }),
    );
    vi.stubGlobal("fetch", stateMock);

    await expect(getGameState(game.id)).resolves.toMatchObject({
      status: "scheduled",
      lastSeq: 0,
    });
    expect(stateMock.mock.calls[0]?.[0]).toBe(
      `http://localhost:3001/games/${game.id}/state`,
    );
  });

  it("lists the server log from a sequence", async () => {
    const mock = fetchMock(() => response([unknownEvent]));
    vi.stubGlobal("fetch", mock);

    await expect(listGameEvents(game.id, 5)).resolves.toEqual({
      events: [unknownEvent],
      projection: "full",
    });
    expect(mock.mock.calls[0]?.[0]).toBe(
      `http://localhost:3001/games/${game.id}/events?fromSeq=5`,
    );

    await listGameEvents(game.id);
    expect(mock.mock.calls[1]?.[0]).toBe(
      `http://localhost:3001/games/${game.id}/events?fromSeq=0`,
    );
  });

  it("rejects a malformed event instead of trusting the JSON cast", async () => {
    vi.stubGlobal(
      "fetch",
      fetchMock(() => response([{ id: "event-1", seq: 5 }])),
    );

    await expect(listGameEvents(game.id)).rejects.toMatchObject({
      name: "ApiError",
      code: "invalid",
    });
  });

  it("reads the redacted projection header", async () => {
    vi.stubGlobal(
      "fetch",
      fetchMock(() =>
        response([unknownEvent], 200, {
          "x-olb-projection": "redacted",
        }),
      ),
    );

    await expect(listGameEvents(game.id)).resolves.toMatchObject({
      projection: "redacted",
    });
  });

  it("creates a game with POST and only the provided optional fields", async () => {
    const mock = fetchMock(() => response(game));
    vi.stubGlobal("fetch", mock);

    await expect(
      createGame({
        homeTeam: "Tiburones",
        awayTeam: "Marlins",
        venue: "Estadio Centenario",
      }),
    ).resolves.toEqual(game);

    const [url, init] = mock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://localhost:3001/games");
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({
      homeTeam: "Tiburones",
      awayTeam: "Marlins",
      venue: "Estadio Centenario",
    });
  });

  it("omits empty optional fields", async () => {
    const mock = fetchMock(() => response(game));
    vi.stubGlobal("fetch", mock);

    await createGame({
      homeTeam: "Tiburones",
      awayTeam: "Marlins",
      scheduledStart: null,
      venue: "   ",
    });

    const [, init] = mock.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(String(init.body))).toEqual({
      homeTeam: "Tiburones",
      awayTeam: "Marlins",
    });
  });

  it("sends the selected organization when the caller has several", async () => {
    const mock = fetchMock(() => response(game));
    vi.stubGlobal("fetch", mock);

    await createGame({
      homeTeam: "Tiburones",
      awayTeam: "Marlins",
      organizationId: "0192f3a2-0100-7000-8000-0000000000aa",
    });

    const [, init] = mock.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(String(init.body))).toEqual({
      homeTeam: "Tiburones",
      awayTeam: "Marlins",
      organizationId: "0192f3a2-0100-7000-8000-0000000000aa",
    });
  });
});

describe("proposal endpoints", () => {
  const proposal: Proposal = {
    id: "0192f3a2-0100-7000-8000-000000000010",
    gameId: game.id,
    createdAt: "2026-11-04T15:12:00.000Z",
    status: "open",
    payload: { kind: "pitch", call: "S" },
  };

  it("creates a proposal with the payload only", async () => {
    const mock = fetchMock(() => response(proposal, 201));
    vi.stubGlobal("fetch", mock);

    await expect(
      createProposal(game.id, { kind: "pitch", call: "S" }),
    ).resolves.toEqual(proposal);

    const [url, init] = mock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`http://localhost:3001/games/${game.id}/proposals`);
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({
      payload: { kind: "pitch", call: "S" },
    });
  });

  it("lists open proposals by default and filters by status", async () => {
    const mock = fetchMock(() => response([proposal]));
    vi.stubGlobal("fetch", mock);

    await expect(listProposals(game.id)).resolves.toEqual([proposal]);
    expect(mock.mock.calls[0]?.[0]).toBe(
      `http://localhost:3001/games/${game.id}/proposals?status=open`,
    );

    await listProposals(game.id, "rejected");
    expect(mock.mock.calls[1]?.[0]).toBe(
      `http://localhost:3001/games/${game.id}/proposals?status=rejected`,
    );

    await listProposals(game.id, "all");
    expect(mock.mock.calls[2]?.[0]).toBe(
      `http://localhost:3001/games/${game.id}/proposals?status=all`,
    );
  });

  it("resolves a proposal with the decision body", async () => {
    const mock = fetchMock(() => response({ ...proposal, status: "accepted" }));
    vi.stubGlobal("fetch", mock);

    await expect(resolveProposal(game.id, proposal.id, "accepted")).resolves.toMatchObject({
      status: "accepted",
    });

    const [url, init] = mock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(
      `http://localhost:3001/games/${game.id}/proposals/${proposal.id}/resolve`,
    );
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({ status: "accepted" });
  });

  it("propagates the status when the game is missing", async () => {
    vi.stubGlobal("fetch", fetchMock(() => response({}, 404)));

    await expect(listProposals("missing")).rejects.toMatchObject({
      name: "ApiError",
      status: 404,
    });
  });
});

describe("toLocalGame", () => {
  it("imports a remote game with empty lineups", () => {
    expect(toLocalGame(game)).toEqual({
      id: game.id,
      homeTeam: game.homeTeam,
      awayTeam: game.awayTeam,
      scheduledStart: game.scheduledStart,
      venue: game.venue,
      createdAt: game.createdAt,
      lineups: { home: null, away: null },
      rules: DEFAULT_RULES,
    });
  });

  it("derives rules from the imported log instead of the defaults", () => {
    const start = gameStart(game.id, 0, { rules: { innings: 7 } });

    expect(toLocalGame(game, [start]).rules).toEqual(
      normalizeRules({ innings: 7 }),
    );
  });
});
