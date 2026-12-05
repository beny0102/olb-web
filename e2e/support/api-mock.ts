import type { Page, Route } from "@playwright/test";
import {
  BOX_SCORE,
  COMPETITION,
  GAME,
  GAME_ID,
  LEAGUE_GAME,
  ORGANIZATION,
  ORG_ADMIN_MEMBERSHIP,
  SCORER_MEMBERSHIP,
  SEASON,
  STANDINGS,
  STATE,
  TEAMS,
  USER,
} from "./fixtures";

export const BROWSER_API_ORIGIN =
  process.env.E2E_BROWSER_API_ORIGIN ?? "http://api.olb.test";

interface MockOptions {
  /** Owner membership used by the scorer session. Defaults to `scorer`. */
  role?: "scorer" | "org_admin";
  /** Make the next event append fail with this status. */
  appendStatus?: number;
  /** Override `/setup/status`. */
  setupStatus?: number;
}

interface Hit {
  gameId: string;
  eventId: string;
  seq: number;
  type: string;
  field: string;
  snippet: string;
}

const REDACTION_HIT: Hit = {
  gameId: GAME_ID,
  eventId: "01900000-0000-7000-8000-000000000004",
  seq: 4,
  type: "note",
  field: "note.text",
  snippet: "Juan Pérez pidió no publicar su nombre.",
};

function json(route: Route, status: number, body: unknown): Promise<void> {
  return route.fulfill({
    status,
    contentType: "application/json",
    headers: {
      "access-control-allow-origin": "*",
      "access-control-allow-headers": "authorization,content-type",
      "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
      "cache-control": "no-store",
    },
    body: JSON.stringify(body),
  });
}

/**
 * Installs the mocked olb-api for one page. Everything the browser fetches
 * from `NEXT_PUBLIC_API_URL` is answered here; tests can override a single
 * endpoint by registering a more specific route afterwards.
 */
export async function installApiMock(page: Page, options: MockOptions = {}) {
  const state = {
    token: "e2e-token",
    appendStatus: options.appendStatus ?? 0,
    setupStatus: options.setupStatus ?? 0,
    nextSeq: GAME.lastSeq + 1,
    redactions: [] as Array<{
      eventId: string;
      gameId: string;
      fieldPath: string;
      reason: string;
      actorUserId: string;
      createdAt: string;
    }>,
    hits: [REDACTION_HIT],
  };
  const memberships = [
    options.role === "org_admin" ? ORG_ADMIN_MEMBERSHIP : SCORER_MEMBERSHIP,
  ];

  await page.route(`${BROWSER_API_ORIGIN}/**`, async (route) => {
    const request = route.request();
    const method = request.method();
    const url = new URL(request.url());
    const path = url.pathname;

    if (method === "OPTIONS") {
      await route.fulfill({
        status: 204,
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-headers": "authorization,content-type",
          "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
        },
      });
      return;
    }

    if (path === "/auth/login" && method === "POST") {
      const body = request.postDataJSON() as { email?: string; password?: string };
      if (body.password === "wrong-password") {
        await json(route, 401, { message: "Credenciales inválidas." });
        return;
      }
      await json(route, 200, {
        token: state.token,
        user: USER,
        memberships,
        scoringOrganizations: [ORGANIZATION],
      });
      return;
    }
    if (path === "/auth/me") {
      await json(route, 200, {
        user: USER,
        memberships,
        scoringOrganizations: [ORGANIZATION],
      });
      return;
    }
    if (path === "/auth/logout") {
      await json(route, 200, { loggedOut: true });
      return;
    }

    if (path === "/games" && method === "GET") {
      await json(route, 200, []);
      return;
    }
    if (path === "/games" && method === "POST") {
      await json(route, 201, {
        ...GAME,
        homeTeam: "Local",
        awayTeam: "Visitante",
        createdAt: "2026-12-05T12:00:00.000Z",
      });
      return;
    }
    if (path === `/games/${GAME_ID}`) {
      await json(route, 200, GAME);
      return;
    }
    if (path === `/games/${GAME_ID}/state`) {
      await json(route, 200, STATE);
      return;
    }
    if (path === `/games/${GAME_ID}/boxscore`) {
      await json(route, 200, BOX_SCORE);
      return;
    }
    if (path === `/games/${GAME_ID}/events` && method === "GET") {
      await json(route, 200, []);
      return;
    }
    if (path === `/games/${GAME_ID}/events` && method === "POST") {
      if (state.appendStatus > 0) {
        const status = state.appendStatus;
        state.appendStatus = 0;
        await json(route, status, {
          message:
            status === 409
              ? "La jugada pertenece a otro juego o quedó fuera de la ventana."
              : "Solicitud rechazada.",
        });
        return;
      }
      const body = request.postDataJSON() as Record<string, unknown>;
      const seq = state.nextSeq++;
      await json(route, 201, {
        ...body,
        contract: "olb.event/1",
        seq,
        recordedAt: new Date().toISOString(),
      });
      return;
    }
    if (path === `/games/${GAME_ID}/proposals`) {
      await json(route, 200, []);
      return;
    }

    if (path === "/organizations") {
      await json(route, 200, [ORGANIZATION]);
      return;
    }
    if (path === "/seasons") {
      await json(route, 200, [SEASON]);
      return;
    }
    if (path === `/seasons/${SEASON.id}/competitions`) {
      await json(route, 200, [COMPETITION]);
      return;
    }
    if (path === `/seasons/${SEASON.id}/games`) {
      await json(route, 200, [LEAGUE_GAME]);
      return;
    }
    if (path === `/seasons/${SEASON.id}/standings`) {
      await json(route, 200, STANDINGS);
      return;
    }
    if (path === `/competitions/${COMPETITION.id}/teams`) {
      await json(route, 200, TEAMS);
      return;
    }
    if (path === `/league-games/${GAME_ID}`) {
      await json(route, 200, { game: LEAGUE_GAME, summary: null });
      return;
    }
    if (path === `/admin/team-seasons/team-season-home` || path === `/admin/team-seasons/team-season-away`) {
      await json(route, 404, { message: "Sin plantilla registrada." });
      return;
    }

    if (path === "/admin/users") {
      await json(route, 200, [USER]);
      return;
    }
    if (path === `/admin/organizations/${ORGANIZATION.id}/teams`) {
      await json(route, 200, []);
      return;
    }
    if (path === `/admin/organizations/${ORGANIZATION.id}/players`) {
      await json(route, 200, []);
      return;
    }
    if (path === "/admin/free-text") {
      const query = url.searchParams.get("q") ?? "";
      await json(route, 200, {
        items: query.trim().length >= 2 ? state.hits : [],
      });
      return;
    }
    if (/^\/admin\/games\/[^/]+\/events\/[^/]+\/redactions$/.test(path) && method === "POST") {
      const parts = path.split("/");
      const gameId = parts[3]!;
      const eventId = parts[5]!;
      const body = request.postDataJSON() as { fields?: string[]; reason?: string };
      const created = (body.fields ?? []).map((fieldPath) => ({
        eventId,
        gameId,
        fieldPath,
        reason: body.reason ?? "",
        actorUserId: USER.id,
        createdAt: new Date().toISOString(),
      }));
      state.redactions.push(...created);
      state.hits = state.hits.filter((hit) => hit.eventId !== eventId);
      await json(route, 201, { redactions: created });
      return;
    }
    if (/^\/admin\/games\/[^/]+\/redactions$/.test(path) && method === "GET") {
      const gameId = path.split("/")[3]!;
      await json(route, 200, {
        gameId,
        redactions: state.redactions.filter((row) => row.gameId === gameId),
      });
      return;
    }
    if (path === "/health/ready") {
      await json(route, 200, { status: "ok" });
      return;
    }

    if (path === "/setup/status") {
      if (state.setupStatus > 0) {
        await json(route, state.setupStatus, {
          message:
            state.setupStatus === 429
              ? "Demasiados intentos."
              : "La configuración no está disponible.",
        });
        return;
      }
      await json(route, 200, { required: true, configured: false });
      return;
    }

    await json(route, 404, { message: `unmocked ${method} ${path}` });
  });

  return state;
}
