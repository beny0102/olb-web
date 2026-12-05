import type { Event, GameState } from "./types";
import { APP_TIME_ZONE } from "./i18n/config";
import type { Translate } from "./i18n/types";
import { displayFreeText, isRedactedText, privateTextLabel } from "./privacy";

const CALLS: Record<string, string> = {
  B: "Bola",
  C: "Strike cantado",
  S: "Strike abanicado",
  F: "Foul",
  T: "Foul tip",
  X: "Bola en juego",
  P: "Pitchout",
  Q: "Otra",
};

const REASONS: Record<string, string> = {
  completed: "finalizado",
  rain: "lluvia",
  forfeit: "incomparecencia",
};

const SOURCES: Record<string, string> = {
  human: "anotador",
  vision: "visión",
  import: "importación",
  system: "sistema",
};

/** Uses the localized catalog when supplied, else the Spanish default copy. */
function localized(
  t: Translate | undefined,
  key: string,
  fallback: string,
  values?: Record<string, string | number>,
): string {
  if (!t) return fallback;
  const value = t(key, values);
  return value === key ? fallback : value;
}

export function callLabel(call: string, t?: Translate): string {
  return localized(t, `format.call.${call}`, CALLS[call] ?? call);
}

export function reasonLabel(reason: string, t?: Translate): string {
  if (isRedactedText(reason)) return privateTextLabel(t);
  return localized(t, `format.reason.${reason}`, REASONS[reason] ?? reason);
}

export function sourceLabel(source: string, t?: Translate): string {
  return localized(t, `format.source.${source}`, SOURCES[source] ?? source);
}

export function inningLabel(state: GameState, t?: Translate): string {
  const half = localized(
    t,
    `format.half.${state.half}`,
    state.half === "top" ? "alta" : "baja",
  );
  return localized(t, "format.inning", `${state.inning}.ª ${half}`, {
    inning: state.inning,
    half,
  });
}

export function outsLabel(outs: number, t?: Translate): string {
  if (outs === 1) return localized(t, "format.outs.one", "1 out");
  return localized(t, "format.outs.other", `${outs} outs`, { count: outs });
}

/** Live telemetry only belongs to a live game; other states name themselves. */
export function scoreboardLine(state: GameState, t?: Translate): string {
  if (state.status === "live") {
    return `${inningLabel(state, t)} · ${outsLabel(state.outs, t)}`;
  }
  return statusLabel(state.status, t);
}

export function eventTitle(event: Event, t?: Translate): string {
  switch (event.type) {
    case "game.start":
      return localized(t, "format.event.start", "Inicio del juego");
    case "game.end":
      return localized(t, "format.event.end", "Fin del juego");
    case "pitch":
      return callLabel(event.payload.call, t);
    case "ball_in_play":
      return localized(t, "format.event.ballInPlay", "Bola puesta en juego");
    case "inning.end": {
      const half = localized(
        t,
        `format.half.${event.payload.half}`,
        event.payload.half === "top" ? "alta" : "baja",
      );
      return localized(t, "format.event.inningEnd", `Fin de la ${half}`, { half });
    }
    case "lineup.set":
      return localized(t, "format.event.lineup", "Alineación");
    case "substitution":
      return localized(t, "format.event.substitution", "Cambio");
    case "runner":
      return localized(t, "format.event.runner", "Corredor");
    case "discrepancy":
      return localized(t, "format.event.discrepancy", "Discrepancia");
    case "amendment":
      return localized(t, "format.event.amendment", "Enmienda");
    case "note":
      return localized(t, "format.event.note", "Nota");
    default:
      return localized(t, "format.event.other", "Evento");
  }
}

/** Replaces the game.end title while a game is suspended. */
export function suspendedTitle(event: Event | null, t?: Translate): string | null {
  if (!event || event.type !== "game.end") return null;
  const reason = reasonLabel(event.payload.reason, t);
  return localized(t, "format.suspended", `Suspendido · ${reason}`, { reason });
}

export function eventDetail(event: Event, t?: Translate): string | null {
  switch (event.type) {
    case "pitch":
      return localized(
        t,
        "format.pitchDetail",
        `${event.payload.count.balls}-${event.payload.count.strikes} · lanzamiento ${event.payload.pitchNo}`,
        {
          balls: event.payload.count.balls,
          strikes: event.payload.count.strikes,
          pitchNo: event.payload.pitchNo,
        },
      );
    case "ball_in_play": {
      const runs = event.payload.runsBattedIn;
      if (runs <= 0) return event.payload.code;
      const runsLabel =
        runs === 1
          ? localized(t, "format.runs.one", "1 carrera")
          : localized(t, "format.runs.other", `${runs} carreras`, { count: runs });
      return `${event.payload.code} · ${runsLabel}`;
    }
    case "inning.end": {
      const runs = event.payload.runsScored;
      const runsLabel =
        runs === 1
          ? localized(t, "format.runs.one", "1 carrera")
          : localized(t, "format.runs.other", `${runs} carreras`, { count: runs });
      return localized(t, "format.inningRuns", `${runsLabel} · ${outsLabel(event.payload.outs)}`, {
        runs: runsLabel,
        outs: outsLabel(event.payload.outs, t),
      });
    }
    case "note":
      return displayFreeText(event.payload.text, t);
    case "game.end":
      return `${event.payload.finalScore.away}-${event.payload.finalScore.home} · ${reasonLabel(event.payload.reason, t)}`;
    default:
      return null;
  }
}

export function formatTime(iso: string, localeTag = "es-MX"): string {
  return new Intl.DateTimeFormat(localeTag, {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: APP_TIME_ZONE,
  }).format(new Date(iso));
}

/**
 * Scheduled starts arrive as `...Z` from the memory store and `...000Z` from
 * Postgres. Date.parse handles both; anything else is reported as missing
 * rather than rendered as "Invalid Date".
 */
export function formatScheduledStart(
  value: string | null | undefined,
  localeTag = "es-ES",
): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(localeTag, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: APP_TIME_ZONE,
  }).format(date);
}

/** Always nine inning columns; shorter payloads are padded with nulls. */
export function formatLinescore(line: readonly (number | null)[]): string[] {
  const length = Math.max(9, line.length);
  return Array.from({ length }, (_, index) => {
    const runs = line[index];
    return runs === null || runs === undefined ? "–" : String(runs);
  });
}

/** Baseball convention: a leading zero is dropped (`.667`, `1.000`). */
export function formatPct(pct: number): string {
  if (!Number.isFinite(pct)) return "—";
  const fixed = pct.toFixed(3);
  return fixed.startsWith("0") ? fixed.slice(1) : fixed;
}

export function statusLabel(status: GameState["status"], t?: Translate): string {
  switch (status) {
    case "scheduled":
      return localized(t, "format.status.scheduled", "Programado");
    case "live":
      return localized(t, "format.status.live", "En vivo");
    case "final":
      return localized(t, "format.status.final", "Final");
    case "suspended":
      return localized(t, "format.status.suspended", "Suspendido");
    case "forfeit":
      return localized(t, "format.status.forfeit", "Incomparecencia");
    default:
      return status;
  }
}
