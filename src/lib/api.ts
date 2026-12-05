import { parseAnyEvent } from "@olb/contract";
import { readEventPages } from "./live-stream";
import type { AnyEvent, BoxScore, GameRecord, GameState, Standings } from "./types";

const SERVER_API_URL = (process.env.API_URL ?? "http://localhost:3001").replace(/\/$/, "");
const REQUEST_TIMEOUT_MS = 8_000;

export { SERVER_API_URL };

/** List pages are capped so a broken `offset` cannot loop forever. */
export const LIST_PAGE_SIZE = 500;
export const LIST_MAX_ITEMS = 5_000;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly path: string,
  ) {
    super(`olb-api ${status} on ${path}`);
    this.name = "ApiError";
  }
}

async function requestJson<T>(
  base: string,
  path: string,
): Promise<{ response: Response; data: T }> {
  let response: Response;
  try {
    response = await fetch(`${base}${path}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw new ApiError(0, path);
  }
  if (!response.ok) throw new ApiError(response.status, path);
  return { response, data: (await response.json()) as T };
}

export async function get<T>(base: string, path: string): Promise<T> {
  return (await requestJson<T>(base, path)).data;
}

function totalCount(response: Response): number | null {
  const raw = response.headers?.get?.("X-Total-Count");
  if (raw === null || raw === undefined || raw.length === 0) return null;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Reads every page of a list endpoint with `limit`/`offset`. The API defaults
 * shorter lists to 100 records, so a single request silently truncates. Stops
 * on a short page or when `X-Total-Count` says the list is complete.
 */
export async function getAllPages<T>(
  base: string,
  path: string,
  options: { pageSize?: number; maxItems?: number } = {},
): Promise<T[]> {
  const pageSize = Math.max(1, options.pageSize ?? LIST_PAGE_SIZE);
  const maxItems = Math.max(pageSize, options.maxItems ?? LIST_MAX_ITEMS);
  const separator = path.includes("?") ? "&" : "?";
  const items: T[] = [];

  while (items.length < maxItems) {
    const pagePath = `${path}${separator}limit=${pageSize}&offset=${items.length}`;
    const { response, data } = await requestJson<unknown>(base, pagePath);
    if (!Array.isArray(data)) throw new ApiError(502, pagePath);
    items.push(...(data as T[]));

    if (data.length < pageSize) return items;
    const total = totalCount(response);
    if (total !== null && items.length >= total) return items;
  }

  throw new ApiError(509, path);
}

/** `/health/ready` is the readiness signal; realtime degradation alone stays ready. */
export interface ReadinessRecord {
  status: "ok" | "unavailable" | string;
}

export function fetchGames(): Promise<GameRecord[]> {
  return getAllPages<GameRecord>(SERVER_API_URL, "/games");
}

export async function fetchReadiness(): Promise<ReadinessRecord> {
  try {
    return await get<ReadinessRecord>(SERVER_API_URL, "/health/ready");
  } catch (error) {
    // The probe answers 503 with `{status:"unavailable"}`; keep that state
    // instead of losing the indicator when the API is not ready yet.
    if (error instanceof ApiError && error.status === 503) {
      return { status: "unavailable" };
    }
    throw error;
  }
}

export function fetchGame(id: string): Promise<GameRecord> {
  return get<GameRecord>(SERVER_API_URL, `/games/${encodeURIComponent(id)}`);
}

export function fetchState(id: string): Promise<GameState> {
  return get<GameState>(SERVER_API_URL, `/games/${encodeURIComponent(id)}/state`);
}

async function fetchEventPage(
  id: string,
  fromSeq: number,
  limit: number,
): Promise<AnyEvent[]> {
  const path = `/games/${encodeURIComponent(id)}/events?fromSeq=${fromSeq}&limit=${limit}`;
  const data = await get<unknown>(SERVER_API_URL, path);
  if (!Array.isArray(data)) throw new ApiError(502, path);
  return data.map((event) => parseAnyEvent(event));
}

/**
 * Fetches events from `fromSeq` (inclusive), page by page. A full 10 000-event
 * page immediately requests the next one; the caller never assumes the page
 * reached the game's `lastSeq`.
 */
export async function fetchEvents(id: string, fromSeq = 0): Promise<AnyEvent[]> {
  const result = await readEventPages(fromSeq, (next, limit) =>
    fetchEventPage(id, next, limit),
  );
  return result.events;
}

export function fetchBoxScore(id: string): Promise<BoxScore> {
  return get<BoxScore>(SERVER_API_URL, `/games/${encodeURIComponent(id)}/boxscore`);
}

export function fetchStandings(): Promise<Standings> {
  return get<Standings>(SERVER_API_URL, "/standings");
}

export type GamePageFailure = "missing" | "unavailable" | "busy" | "offline";

/** Maps an API failure without conflating a degraded server with a network loss. */
export function classifyGamePageFailure(error: unknown): GamePageFailure {
  if (!(error instanceof ApiError)) return "offline";
  if (error.status === 0) return "offline";
  if (error.status === 404) return "missing";
  if (error.status === 429) return "busy";
  return "unavailable";
}

export type GamePageData =
  | { kind: "ok"; game: GameRecord; state: GameState; events: AnyEvent[]; boxScore: BoxScore }
  | { kind: "missing" }
  | { kind: "unavailable" }
  | { kind: "busy" }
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
    return { kind: classifyGamePageFailure(error) };
  }
}
