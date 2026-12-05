import { parseAnyEvent } from "@olb/contract";
import type { AnyEvent, BoxScore, GameRecord, GameState, Standings } from "./types";

const SERVER_API_URL = (process.env.API_URL ?? "http://localhost:3001").replace(/\/$/, "");

export { SERVER_API_URL };

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly path: string,
  ) {
    super(`olb-api ${status} on ${path}`);
    this.name = "ApiError";
  }
}

export async function get<T>(base: string, path: string): Promise<T> {
  const response = await fetch(`${base}${path}`, { cache: "no-store" });
  if (!response.ok) throw new ApiError(response.status, path);
  return (await response.json()) as T;
}

export interface HealthRecord {
  status: string;
  contract: string;
  storage: string;
  time: string;
}

export function fetchGames(): Promise<GameRecord[]> {
  return get<GameRecord[]>(SERVER_API_URL, "/games");
}

export function fetchHealth(): Promise<HealthRecord> {
  return get<HealthRecord>(SERVER_API_URL, "/health");
}

export function fetchGame(id: string): Promise<GameRecord> {
  return get<GameRecord>(SERVER_API_URL, `/games/${encodeURIComponent(id)}`);
}

export function fetchState(id: string): Promise<GameState> {
  return get<GameState>(SERVER_API_URL, `/games/${encodeURIComponent(id)}/state`);
}

export async function fetchEvents(id: string, fromSeq = 0): Promise<AnyEvent[]> {
  const path = `/games/${encodeURIComponent(id)}/events?fromSeq=${fromSeq}`;
  const data = await get<unknown>(SERVER_API_URL, path);
  if (!Array.isArray(data)) throw new ApiError(502, path);
  return data.map((event) => parseAnyEvent(event));
}

export function fetchBoxScore(id: string): Promise<BoxScore> {
  return get<BoxScore>(SERVER_API_URL, `/games/${encodeURIComponent(id)}/boxscore`);
}

export function fetchStandings(): Promise<Standings> {
  return get<Standings>(SERVER_API_URL, "/standings");
}

export type GamePageData =
  | { kind: "ok"; game: GameRecord; state: GameState; events: AnyEvent[]; boxScore: BoxScore }
  | { kind: "missing" }
  | { kind: "offline" };

export async function fetchGamePage(id: string): Promise<GamePageData> {
  try {
    const [game, state, events, boxScore] = await Promise.all([
      fetchGame(id),
      fetchState(id),
      fetchEvents(id),
      fetchBoxScore(id),
    ]);
    return { kind: "ok", game, state, events, boxScore };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return { kind: "missing" };
    return { kind: "offline" };
  }
}
