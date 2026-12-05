import type { Event } from "@olb/contract/types";
import type { Translate } from "@/lib/i18n/types";
import { appliedEvents, type GameState } from "./fold";
import { displayFreeText } from "@/lib/privacy";
import { localized } from "./messages";

/**
 * One row of the public linescore. A half inning only gets a number once its
 * `inning.end` exists; an unplayed or still-open half stays `null`, exactly as
 * the viewer's `deriveLinescore` in olb-web renders it.
 */
export interface InningLine {
  inning: number;
  away: number | null;
  home: number | null;
}

export interface Linescore {
  innings: InningLine[];
  awayTotal: number;
  homeTotal: number;
  hasData: boolean;
}

/** The public status chip: scheduled, live (including suspended) or final. */
export type PreviewStatus = "scheduled" | "live" | "final";

export function previewStatus(state: Pick<GameState, "status">): PreviewStatus {
  if (state.status === "final" || state.status === "forfeit") return "final";
  if (state.status === "live" || state.status === "suspended") return "live";
  return "scheduled";
}

/**
 * Closed half innings only. Totals come from the same `runsScored` the log
 * states, so they match the viewer's linescore; the R column of the breakdown
 * still prefers the local `GameState` score.
 */
export function deriveLinescore(events: readonly Event[]): Linescore {
  const rows = new Map<number, { away: number | null; home: number | null }>();
  let awayTotal = 0;
  let homeTotal = 0;

  for (const event of appliedEvents(events)) {
    if (event.type !== "inning.end") continue;
    const row = rows.get(event.payload.inning) ?? { away: null, home: null };
    if (event.payload.half === "top") {
      row.away = event.payload.runsScored;
      awayTotal += event.payload.runsScored;
    } else {
      row.home = event.payload.runsScored;
      homeTotal += event.payload.runsScored;
    }
    rows.set(event.payload.inning, row);
  }

  const lastInning = rows.size === 0 ? 0 : Math.max(...rows.keys());
  const innings: InningLine[] = [];
  for (let inning = 1; inning <= lastInning; inning += 1) {
    const row = rows.get(inning);
    innings.push({
      inning,
      away: row?.away ?? null,
      home: row?.home ?? null,
    });
  }

  return { innings, awayTotal, homeTotal, hasData: rows.size > 0 };
}

const PITCH_LABELS: Record<string, string> = {
  B: "Bola",
  C: "Strike cantado",
  S: "Strike abanicado",
  F: "Foul",
  T: "Foul tip",
  X: "Bola en juego",
  P: "Pitchout",
  Q: "Otra",
  H: "Golpeado por el pitcher",
};

const RUNNER_LABELS: Record<string, string> = {
  steal: "Robo de base",
  caught_stealing: "Out en intento de robo",
  pickoff: "Out en pickoff",
  wild_pitch: "Lanzamiento descontrolado",
  passed_ball: "Bola pasada",
  balk: "Balk",
  placed: "Corredor automático",
  other: "Movimiento de corredor",
};

/** A label for a ball in play when the log has no description. */
function ballInPlayLabel(
  code: string,
  runsBattedIn: number,
  t?: Translate,
): string {
  let key: string;
  let fallback: string;
  if (/GDP/i.test(code)) [key, fallback] = ["doublePlay", "Doble play"];
  else if (/SH/i.test(code)) [key, fallback] = ["sacrifice", "Sacrificio"];
  else if (/^E/i.test(code)) [key, fallback] = ["error", "Error"];
  else if (/^FC/i.test(code)) [key, fallback] = ["fieldersChoice", "Elección del fildeador"];
  else if (/^HR/i.test(code)) [key, fallback] = ["homeRun", "Home run"];
  else if (/^S/i.test(code)) [key, fallback] = ["single", "Sencillo"];
  else if (/^D/i.test(code)) [key, fallback] = ["double", "Doble"];
  else if (/^T/i.test(code)) [key, fallback] = ["triple", "Triple"];
  else if (/\/G/i.test(code)) [key, fallback] = ["groundOut", "Out en primera"];
  else [key, fallback] = ["inPlay", "Bola en juego"];

  const label = localized(t, `scorer.lastPlay.ballInPlay.${key}`, fallback);
  const runs =
    runsBattedIn === 1
      ? localized(t, "format.runs.one", "1 carrera")
      : localized(t, "format.runs.other", `${runsBattedIn} carreras`, {
          count: runsBattedIn,
        });
  if (runsBattedIn === 1) return localized(t, "scorer.lastPlay.withRuns", `${label} · ${runs}`, { play: label, runs });
  if (runsBattedIn > 1) return localized(t, "scorer.lastPlay.withRuns", `${label} · ${runs}`, { play: label, runs });
  return label;
}

/**
 * A short, deterministic description of the last play. A `ball_in_play`
 * description written by the scorekeeper always wins; the fallback maps the
 * pitch call or the play code so an offline log still says something useful.
 * `names` resolves runner ids to names.
 */
export function describeLastPlay(
  events: readonly Event[],
  names: Readonly<Record<string, string>> = {},
  t?: Translate,
): string {
  const applied = appliedEvents(events).filter(
    (event) => event.type !== "amendment" && event.type !== "discrepancy",
  );
  const event = applied[applied.length - 1];
  if (!event) return localized(t, "scorer.lastPlay.empty", "Sin jugadas todavía");

  switch (event.type) {
    case "game.start":
      return localized(t, "scorer.lastPlay.start", "Inicio del juego");
    case "game.end":
      return localized(t, "scorer.lastPlay.end", "Final");
    case "game.suspend":
      return localized(t, "scorer.lastPlay.suspended", "Juego suspendido");
    case "game.resume":
      return localized(t, "scorer.lastPlay.resumed", "Juego reanudado");
    case "pitch":
      return localized(
        t,
        `scorer.proposal.pitch.${event.payload.call}`,
        PITCH_LABELS[event.payload.call] ?? "Lanzamiento",
      );
    case "ball_in_play": {
      const description = displayFreeText(event.payload.description, t);
      if (description) return description;
      return ballInPlayLabel(event.payload.code, event.payload.runsBattedIn, t);
    }
    case "inning.end":
      return localized(t, "scorer.lastPlay.change", "Cambio");
    case "runner": {
      const base = localized(
        t,
        `scorer.lastPlay.runner.${event.payload.kind}`,
        RUNNER_LABELS[event.payload.kind] ?? "Movimiento de corredor",
      );
      const name = names[event.payload.player];
      return name ? `${base} · ${name}` : base;
    }
    case "substitution":
      return localized(t, "scorer.lastPlay.substitution", "Cambio");
    case "ejection":
      return localized(t, "scorer.lastPlay.ejection", "Expulsión");
    case "interference":
      return localized(t, "scorer.lastPlay.interference", "Interferencia");
    case "note":
      return displayFreeText(event.payload.text, t) ?? localized(t, "format.event.note", "Nota");
    case "lineup.set":
      return localized(t, "scorer.lastPlay.lineup", "Alineación");
    default:
      return localized(t, "scorer.lastPlay.play", "Jugada");
  }
}

/** Uppercase club mark for the compact scoreboard, same idea as the viewer. */
export function teamAbbr(name: string): string {
  const cleaned = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, " ")
    .trim();

  if (cleaned.length === 0) return "OLB";
  const words = cleaned.split(/\s+/);
  if (words.length >= 3) {
    return words
      .slice(0, 3)
      .map((word) => word[0] ?? "")
      .join("");
  }
  if (words.length === 2) {
    return `${words[0]?.slice(0, 2) ?? ""}${words[1]?.[0] ?? ""}`;
  }
  return words[0]?.slice(0, 3) ?? "OLB";
}
