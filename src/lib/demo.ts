import { foldGame } from "@olb/contract/domain";
import type { Event, GameRecord } from "./types";

const GAME_ID = "0192f3a0-5b11-7a02-8f3c-1c9d2e3f4a50";
const BATTER = "0192f3a2-0001-7000-8000-000000000001";
const PITCHER = "0192f3a2-0001-7000-8000-000000000002";
const RUNNER = "0192f3a2-0001-7000-8000-000000000003";
const BASE = Date.parse("2026-04-11T23:41:00.000Z");

function demoEvent(seq: number, type: Event["type"], payload: unknown): Event {
  const at = new Date(BASE + seq * 1000).toISOString();
  return {
    contract: "olb.event/1",
    id: `0192f401-0000-7000-8000-${seq.toString(16).padStart(12, "0")}`,
    gameId: GAME_ID,
    seq,
    occurredAt: at,
    recordedAt: at,
    type,
    source: "human",
    actor: { kind: "user", id: "demo-scorer" },
    payload,
  } as Event;
}

const pitch = (seq: number, call: string, balls: number, strikes: number) =>
  demoEvent(seq, "pitch", {
    pitchNo: seq,
    batter: BATTER,
    pitcher: PITCHER,
    count: { balls, strikes },
    call,
  });

export const demoGame: GameRecord = {
  id: GAME_ID,
  homeTeam: "Marlins",
  awayTeam: "Tiburones",
  scheduledStart: null,
  venue: null,
  createdAt: new Date(BASE).toISOString(),
  lastSeq: 11,
};

export const demoEvents: Event[] = [
  demoEvent(0, "game.start", { venue: "Campo Norte", startedAt: new Date(BASE).toISOString() }),
  pitch(1, "B", 0, 0),
  pitch(2, "S", 0, 0),
  pitch(3, "F", 0, 1),
  pitch(4, "B", 0, 2),
  demoEvent(5, "ball_in_play", {
    batter: BATTER,
    code: "HR/F",
    description: "Cuadrangular al jardín izquierdo",
    runsBattedIn: 1,
  }),
  demoEvent(6, "inning.end", { inning: 1, half: "top", runsScored: 1, outs: 3 }),
  pitch(7, "B", 0, 0),
  pitch(8, "S", 1, 0),
  demoEvent(9, "ball_in_play", { batter: BATTER, code: "8/F", runsBattedIn: 0 }),
  demoEvent(10, "runner", {
    player: RUNNER,
    from: "1",
    to: "2",
    kind: "steal",
    out: false,
  }),
  demoEvent(11, "note", { text: "Transmisión de demostración, sin cámaras." }),
];

export const demoState = foldGame(demoEvents);
export const demoBundle = {
  game: demoGame,
  state: demoState,
  events: demoEvents,
};
