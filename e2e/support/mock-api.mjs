import { createServer } from "node:http";

/**
 * Minimal olb-api stand-in for server-rendered portal pages. Browser requests
 * are intercepted with `page.route` in every test; this process only exists so
 * `next start` can render `/` and `/games/[id]` without a real backend.
 */
const PORT = Number(process.env.E2E_API_PORT ?? 4311);

const GAME = {
  id: "01900000-0000-7000-8000-0000000000aa",
  homeTeam: "Tiburones",
  awayTeam: "Cañeros",
  scheduledStart: "2026-12-05T18:00:00.000Z",
  venue: "Parque Central",
  createdAt: "2026-12-01T10:00:00.000Z",
  lastSeq: 4,
};

const LEAGUE_GAME = {
  ...GAME,
  seasonId: "season-2026",
  competitionId: "competition-north",
  homeTeamSeasonId: "team-season-home",
  awayTeamSeasonId: "team-season-away",
  coverage: "full",
  dataSource: "official",
  rulesProfile: null,
  status: "live",
  score: { home: 2, away: 1 },
};

const STATE = {
  status: "live",
  inning: 3,
  half: "top",
  outs: 1,
  count: { balls: 1, strikes: 2 },
  bases: { first: "away-player-4", second: null, third: "away-player-2" },
  score: { home: 2, away: 1 },
  battingTeam: "away",
  lastSeq: 4,
  lineups: null,
  batter: "away-player-3",
  pitcher: "home-player-1",
  pitchCounts: {},
  rules: null,
  ignoredEvents: 0,
  plateAppearances: { home: 9, away: 10 },
  runsThisHalf: 0,
  linescore: {
    innings: [
      { inning: 1, away: 1, home: 0 },
      { inning: 2, away: 0, home: 2 },
    ],
    awayTotal: 1,
    homeTotal: 2,
    hasData: true,
  },
};

const SEASON = {
  id: "season-2026",
  organizationId: "org-1",
  name: "Temporada 2026",
  year: 2026,
  status: "active",
  startsOn: "2026-03-01",
  endsOn: "2026-11-30",
};

const COMPETITION = {
  id: "competition-north",
  seasonId: SEASON.id,
  parentId: null,
  name: "Zona Norte",
  kind: "division",
  level: 1,
  sortOrder: 1,
};

const TEAMS = [
  {
    id: "team-season-home",
    teamId: "team-home",
    seasonId: SEASON.id,
    competitionId: COMPETITION.id,
    name: "Tiburones",
    abbreviation: "TIB",
    teamName: "Tiburones",
    competitionName: COMPETITION.name,
  },
  {
    id: "team-season-away",
    teamId: "team-away",
    seasonId: SEASON.id,
    competitionId: COMPETITION.id,
    name: "Cañeros",
    abbreviation: "CAN",
    teamName: "Cañeros",
    competitionName: COMPETITION.name,
  },
];

const STANDINGS = [
  {
    competitionId: COMPETITION.id,
    competitionName: COMPETITION.name,
    teams: [
      {
        teamSeasonId: "team-season-home",
        team: "Tiburones",
        w: 8,
        l: 2,
        runsFor: 61,
        runsAgainst: 38,
        pct: 0.8,
        gamesPlayed: 10,
      },
      {
        teamSeasonId: "team-season-away",
        team: "Cañeros",
        w: 6,
        l: 4,
        runsFor: 52,
        runsAgainst: 47,
        pct: 0.6,
        gamesPlayed: 10,
      },
    ],
  },
];

function send(res, status, body) {
  const payload = body === undefined ? "" : JSON.stringify(body);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(payload),
    "access-control-allow-origin": "*",
    "access-control-allow-headers": "authorization,content-type",
    "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    "cache-control": "no-store",
  });
  res.end(payload);
}

const server = createServer((req, res) => {
  if (req.method === "OPTIONS") {
    send(res, 204);
    return;
  }

  const url = new URL(req.url ?? "/", `http://127.0.0.1:${PORT}`);
  const path = url.pathname;

  if (path === "/health/ready") return send(res, 200, { status: "ok" });
  if (path === "/seasons") return send(res, 200, [SEASON]);
  if (path === `/seasons/${SEASON.id}/competitions`) return send(res, 200, [COMPETITION]);
  if (path === `/seasons/${SEASON.id}/games`) return send(res, 200, [LEAGUE_GAME]);
  if (path === `/seasons/${SEASON.id}/standings`) return send(res, 200, STANDINGS);
  if (path === `/competitions/${COMPETITION.id}/teams`) return send(res, 200, TEAMS);
  if (path === `/league-games/${GAME.id}`) {
    return send(res, 200, { game: LEAGUE_GAME, summary: null });
  }
  if (path === `/games/${GAME.id}`) return send(res, 200, GAME);
  if (path === `/games/${GAME.id}/state`) return send(res, 200, STATE);
  if (path === `/games/${GAME.id}/events`) return send(res, 200, []);
  if (path === `/games/${GAME.id}/boxscore`) {
    return send(res, 200, {
      gameId: GAME.id,
      status: "live",
      home: { runs: 2, hits: 5, errors: 0, linescore: [0, 2, null], batting: [], pitching: [] },
      away: { runs: 1, hits: 4, errors: 1, linescore: [1, 0, null], batting: [], pitching: [] },
    });
  }
  if (path === "/games") return send(res, 200, []);
  if (path === "/standings") return send(res, 200, { teams: [] });

  send(res, 404, { message: `unmocked ${req.method} ${path}` });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`[e2e mock api] http://127.0.0.1:${PORT}`);
});
