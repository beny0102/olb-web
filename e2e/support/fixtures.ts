import type { Page } from "@playwright/test";

export const GAME_ID = "01900000-0000-7000-8000-0000000000aa";
export const HOME = "Tiburones";
export const AWAY = "Cañeros";

export const USER = {
  id: "user-scorer-1",
  email: "anotador@olb.test",
  name: "Ana Anotadora",
  status: "active" as const,
  createdAt: "2026-01-01T00:00:00.000Z",
};

export const SCORER_MEMBERSHIP = {
  id: "membership-scorer-1",
  userId: USER.id,
  scopeType: "organization" as const,
  scopeId: "org-1",
  role: "scorer" as const,
  createdAt: "2026-01-02T00:00:00.000Z",
};

export const ORG_ADMIN_MEMBERSHIP = {
  id: "membership-admin-1",
  userId: USER.id,
  scopeType: "organization" as const,
  scopeId: "org-1",
  role: "org_admin" as const,
  createdAt: "2026-01-02T00:00:00.000Z",
};

export const ORGANIZATION = {
  id: "org-1",
  name: "Liga Metropolitana",
  slug: "metropolitana",
  createdAt: "2026-01-01T00:00:00.000Z",
};

export const GAME = {
  id: GAME_ID,
  homeTeam: HOME,
  awayTeam: AWAY,
  scheduledStart: "2026-12-05T18:00:00.000Z",
  venue: "Parque Central",
  createdAt: "2026-12-01T10:00:00.000Z",
  lastSeq: 3,
};

export const LEAGUE_GAME = {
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

export const SEASON = {
  id: "season-2026",
  organizationId: ORGANIZATION.id,
  name: "Temporada 2026",
  year: 2026,
  status: "active" as const,
  startsOn: "2026-03-01",
  endsOn: "2026-11-30",
};

export const COMPETITION = {
  id: "competition-north",
  seasonId: SEASON.id,
  parentId: null,
  name: "Zona Norte",
  kind: "division" as const,
  level: 1,
  sortOrder: 1,
};

export const TEAMS = [
  {
    id: "team-season-home",
    teamId: "team-home",
    seasonId: SEASON.id,
    competitionId: COMPETITION.id,
    name: HOME,
    abbreviation: "TIB",
    teamName: HOME,
    competitionName: COMPETITION.name,
  },
  {
    id: "team-season-away",
    teamId: "team-away",
    seasonId: SEASON.id,
    competitionId: COMPETITION.id,
    name: AWAY,
    abbreviation: "CAN",
    teamName: AWAY,
    competitionName: COMPETITION.name,
  },
];

export const STANDINGS = [
  {
    competitionId: COMPETITION.id,
    competitionName: COMPETITION.name,
    teams: [
      {
        teamSeasonId: "team-season-home",
        team: HOME,
        w: 8,
        l: 2,
        runsFor: 61,
        runsAgainst: 38,
        pct: 0.8,
        gamesPlayed: 10,
      },
      {
        teamSeasonId: "team-season-away",
        team: AWAY,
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

export const DEFAULT_RULES = {
  innings: 9,
  mercy: false,
  inningLimit: null,
  dh: true,
  courtesyRunner: false,
  pitchLimit: null,
  extraInningsPlacedRunner: false,
  mercyRuns: 10,
  mercyAfterInning: 5,
  extraInnings: true,
  minimumInnings: 5,
  allowTies: false,
};

export const STATE = {
  status: "live",
  inning: 3,
  half: "top",
  outs: 1,
  count: { balls: 1, strikes: 2 },
  bases: { first: "01900000-0000-7000-8000-000000000204", second: null, third: "01900000-0000-7000-8000-000000000202" },
  score: { home: 2, away: 1 },
  battingTeam: "away",
  lastSeq: 3,
  lineups: null,
  batter: "01900000-0000-7000-8000-000000000203",
  pitcher: "01900000-0000-7000-8000-000000000101",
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

export const BOX_SCORE = {
  gameId: GAME_ID,
  status: "live",
  home: {
    runs: 2,
    hits: 5,
    errors: 0,
    linescore: [0, 2, null],
    batting: [],
    pitching: [],
  },
  away: {
    runs: 1,
    hits: 4,
    errors: 1,
    linescore: [1, 0, null],
    batting: [],
    pitching: [],
  },
};

function playerId(team: "home" | "away", slot: number): string {
  return `01900000-0000-7000-8000-000000000${team === "home" ? "1" : "2"}${String(slot).padStart(2, "0")}`;
}

function lineup(team: "home" | "away") {
  const players = Array.from({ length: 9 }, (_, index) => ({
    id: playerId(team, index + 1),
    name: `${team === "home" ? HOME : AWAY} ${index + 1}`,
    position: String(index + 1) as "1",
    battingSlot: index + 1,
  }));
  return { team, players, pitcherId: playerId(team, 1) };
}

export const LOCAL_GAME = {
  ...GAME,
  lineups: { home: lineup("home"), away: lineup("away") },
  rules: DEFAULT_RULES,
  seasonId: SEASON.id,
  competitionId: COMPETITION.id,
  homeTeamSeasonId: "team-season-home",
  awayTeamSeasonId: "team-season-away",
  coverage: "full",
  dataSource: "official",
  status: "live",
  score: { home: 2, away: 1 },
};

const SETUP_EVENTS = [
  {
    contract: "olb.event/1",
    id: "01900000-0000-7000-8000-000000000001",
    gameId: GAME_ID,
    seq: 1,
    type: "game.start",
    occurredAt: "2026-12-05T18:00:00.000Z",
    recordedAt: "2026-12-05T18:00:01.000Z",
    source: "human",
    actor: { kind: "user", id: "e2e-scorer" },
    payload: { home: { name: HOME }, away: { name: AWAY }, rules: DEFAULT_RULES },
  },
  {
    contract: "olb.event/1",
    id: "01900000-0000-7000-8000-000000000002",
    gameId: GAME_ID,
    seq: 2,
    type: "lineup.set",
    occurredAt: "2026-12-05T18:00:02.000Z",
    recordedAt: "2026-12-05T18:00:03.000Z",
    source: "human",
    actor: { kind: "user", id: "e2e-scorer" },
    payload: { team: "away", battingOrder: lineup("away").players.map((p) => ({ player: p.id, position: p.position })), pitcher: "away-player-1" },
  },
  {
    contract: "olb.event/1",
    id: "01900000-0000-7000-8000-000000000003",
    gameId: GAME_ID,
    seq: 3,
    type: "lineup.set",
    occurredAt: "2026-12-05T18:00:04.000Z",
    recordedAt: "2026-12-05T18:00:05.000Z",
    source: "human",
    actor: { kind: "user", id: "e2e-scorer" },
    payload: { team: "home", battingOrder: lineup("home").players.map((p) => ({ player: p.id, position: p.position })), pitcher: "home-player-1" },
  },
];

function pendingPitch() {
  return {
    contract: "olb.event/1",
    id: "01900000-0000-7000-8000-000000000004",
    gameId: GAME_ID,
    seq: 4,
    type: "pitch",
    occurredAt: "2026-12-05T18:00:06.000Z",
    recordedAt: "2026-12-05T18:00:06.500Z",
    source: "human",
    actor: { kind: "user", id: "e2e-scorer" },
    payload: {
      batter: playerId("away", 3),
      pitcher: playerId("home", 1),
      count: { balls: 0, strikes: 0 },
      call: "B",
      pitchNo: 1,
    },
  };
}

function finalEvent() {
  return {
    contract: "olb.event/1",
    id: "01900000-0000-7000-8000-000000000005",
    gameId: GAME_ID,
    seq: 4,
    type: "game.end",
    occurredAt: "2026-12-05T20:30:00.000Z",
    recordedAt: "2026-12-05T20:30:01.000Z",
    source: "human",
    actor: { kind: "user", id: "e2e-scorer" },
    payload: { reason: "completed", finalScore: { home: 2, away: 1 } },
  };
}

export interface SeedOptions {
  pendingPitch?: boolean;
  final?: boolean;
}

/** Writes a started game into the scorer IndexedDB before the app opens it. */
export async function seedScorerGame(page: Page, options: SeedOptions = {}): Promise<void> {
  const stored = [
    ...SETUP_EVENTS.map((event, localSeq) => ({
      gameId: GAME_ID,
      localSeq,
      status: "synced" as const,
      event,
    })),
    ...(options.final
      ? [{ gameId: GAME_ID, localSeq: 3, status: "synced" as const, event: finalEvent() }]
      : options.pendingPitch
        ? [{ gameId: GAME_ID, localSeq: 3, status: "pending" as const, event: pendingPitch() }]
        : []),
  ];

  await page.evaluate(
    async ({ game, events }) => {
      const database = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open("olb-scorer", 2);
        request.onupgradeneeded = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains("games")) {
            db.createObjectStore("games", { keyPath: "id" });
          }
          if (!db.objectStoreNames.contains("events")) {
            const store = db.createObjectStore("events", { keyPath: ["gameId", "localSeq"] });
            store.createIndex("byGame", "gameId");
            store.createIndex("byStatus", ["gameId", "status"]);
          }
          if (!db.objectStoreNames.contains("sync")) {
            db.createObjectStore("sync", { keyPath: "gameId" });
          }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });

      await new Promise<void>((resolve, reject) => {
        const transaction = database.transaction(["games", "events"], "readwrite");
        transaction.objectStore("games").put(game);
        for (const event of events) transaction.objectStore("events").put(event);
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
      });
      database.close();
    },
    { game: LOCAL_GAME, events: stored },
  );
}

/** Seeds the shared admin/scorer token before the first navigation. */
export async function seedToken(page: Page, token = "e2e-token"): Promise<void> {
  await page.addInitScript((value) => {
    window.localStorage.setItem("olb.admin.token", value);
  }, token);
}
