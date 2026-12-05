import { parseAnyEvent } from "@olb/contract";
import type { AnyEvent, BoxScore, GameState } from "./types";

// Production builds must set NEXT_PUBLIC_API_URL to the API origin.
const BASE = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001").replace(/\/$/, "");

export function apiBase(): string {
  return BASE;
}

export function gameStreamUrl(id: string): string {
  return `${apiBase()}/games/${encodeURIComponent(id)}/stream`;
}

async function get<T>(path: string): Promise<T> {
  const response = await fetch(`${BASE}${path}`, { cache: "no-store" });
  if (!response.ok) throw new Error(`olb-api ${response.status} on ${path}`);
  return (await response.json()) as T;
}

export function clientState(id: string): Promise<GameState> {
  return get<GameState>(`/games/${encodeURIComponent(id)}/state`);
}

export async function clientEvents(id: string, fromSeq: number): Promise<AnyEvent[]> {
  const data = await get<unknown>(`/games/${encodeURIComponent(id)}/events?fromSeq=${fromSeq}`);
  if (!Array.isArray(data)) throw new Error("olb-api returned an invalid event log");
  return data.map((event) => parseAnyEvent(event));
}

export function clientBoxScore(id: string): Promise<BoxScore> {
  return get<BoxScore>(`/games/${encodeURIComponent(id)}/boxscore`);
}
