import { parseAnyEvent } from "@olb/contract";
import {
  EVENT_PAGE_SIZE,
  readEventPages,
  type EventPageResult,
} from "./live-stream";
import type { AnyEvent, BoxScore, GameState } from "./types";

// Production builds must set NEXT_PUBLIC_API_URL to the API origin.
const BASE = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001").replace(/\/$/, "");
const TIMEOUT_MS = 8_000;

export function apiBase(): string {
  return BASE;
}

export function gameStreamUrl(id: string): string {
  return `${apiBase()}/games/${encodeURIComponent(id)}/stream`;
}

async function get<T>(path: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new Error(`olb-api network failure on ${path}`);
  }
  if (!response.ok) throw new Error(`olb-api ${response.status} on ${path}`);
  return (await response.json()) as T;
}

export function clientState(id: string): Promise<GameState> {
  return get<GameState>(`/games/${encodeURIComponent(id)}/state`);
}

export async function clientEvents(
  id: string,
  fromSeq: number,
  limit = EVENT_PAGE_SIZE,
): Promise<AnyEvent[]> {
  const data = await get<unknown>(
    `/games/${encodeURIComponent(id)}/events?fromSeq=${fromSeq}&limit=${limit}`,
  );
  if (!Array.isArray(data)) throw new Error("olb-api returned an invalid event log");
  return data.map((event) => parseAnyEvent(event));
}

/**
 * Catch-up read for the viewer. Pages until a short page; the returned cursor
 * is the highest seq actually received, never the caller's target.
 */
export function clientEventRange(
  id: string,
  fromSeq: number,
  options?: { pageSize?: number; maxPages?: number },
): Promise<EventPageResult> {
  return readEventPages(
    fromSeq,
    (next, limit) => clientEvents(id, next, limit),
    options,
  );
}

export function clientBoxScore(id: string): Promise<BoxScore> {
  return get<BoxScore>(`/games/${encodeURIComponent(id)}/boxscore`);
}
