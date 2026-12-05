import { ApiError, getAllPages, get, SERVER_API_URL } from "./api";
import type {
  LeagueCompetition,
  LeagueGame,
  LeagueGameDetail,
  LeagueSeason,
  LeagueSeasonOverview,
  LeagueSeasonStats,
  LeagueStandingGroup,
  LeagueTeamSeason,
  LeagueTeamSeasonView,
} from "./types";

function path(segment: string): string {
  return segment.startsWith("/") ? segment : `/${segment}`;
}

export function fetchLeagueSeasons(): Promise<LeagueSeason[]> {
  return getAllPages<LeagueSeason>(SERVER_API_URL, path("/seasons"));
}

export function fetchLeagueSeason(id: string): Promise<LeagueSeasonOverview> {
  return get<LeagueSeasonOverview>(SERVER_API_URL, path(`/seasons/${encodeURIComponent(id)}`));
}

export function fetchLeagueCompetitions(id: string): Promise<LeagueCompetition[]> {
  return getAllPages<LeagueCompetition>(
    SERVER_API_URL,
    path(`/seasons/${encodeURIComponent(id)}/competitions`),
  );
}

export function fetchLeagueTeams(competitionId: string): Promise<LeagueTeamSeason[]> {
  return getAllPages<LeagueTeamSeason>(
    SERVER_API_URL,
    path(`/competitions/${encodeURIComponent(competitionId)}/teams`),
  );
}

export function fetchTeamSeason(id: string): Promise<LeagueTeamSeasonView> {
  return get<LeagueTeamSeasonView>(
    SERVER_API_URL,
    path(`/team-seasons/${encodeURIComponent(id)}`),
  );
}

export function fetchLeagueGames(seasonId: string): Promise<LeagueGame[]> {
  return getAllPages<LeagueGame>(
    SERVER_API_URL,
    path(`/seasons/${encodeURIComponent(seasonId)}/games`),
  );
}

export function fetchLeagueStandings(seasonId: string): Promise<LeagueStandingGroup[]> {
  return get<LeagueStandingGroup[]>(
    SERVER_API_URL,
    path(`/seasons/${encodeURIComponent(seasonId)}/standings`),
  );
}

export function fetchSeasonStats(
  seasonId: string,
  competitionId?: string,
): Promise<LeagueSeasonStats> {
  const query = competitionId ? `?competitionId=${encodeURIComponent(competitionId)}` : "";
  return get<LeagueSeasonStats>(
    SERVER_API_URL,
    path(`/seasons/${encodeURIComponent(seasonId)}/stats${query}`),
  );
}

/**
 * The outcome of a league detail read. Only a 404 means the game has no league
 * record and the legacy `/games/:id` viewer is the right fallback. A 5xx or a
 * network failure is a degraded read: the caller must say so instead of
 * silently showing the legacy path as if no league record existed.
 */
export type LeagueGameLookup =
  | { kind: "found"; detail: LeagueGameDetail }
  | { kind: "missing" }
  | { kind: "degraded"; status: number };

/**
 * A detail read for one league game. A 404 is `missing`; a server error, a
 * timeout or an unreachable API is `degraded` and carries the transport status
 * (0 for a network failure) so the page can report the real state.
 */
export async function fetchLeagueGame(id: string): Promise<LeagueGameLookup> {
  try {
    const detail = await get<LeagueGameDetail>(
      SERVER_API_URL,
      path(`/league-games/${encodeURIComponent(id)}`),
    );
    return { kind: "found", detail };
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 0;
    return status === 404 ? { kind: "missing" } : { kind: "degraded", status };
  }
}
