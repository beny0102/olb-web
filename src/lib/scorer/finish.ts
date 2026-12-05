import {
  finishEligibility,
  finishMode as domainFinishMode,
  regulationInnings,
  type EffectiveRules,
  type GameState,
} from "@olb/contract/domain";
import type { Translate } from "@/lib/i18n/types";
import { localized } from "./messages";

/** How the current state may be closed, if at all. */
export type FinishMode = "completed" | "shortened" | "blocked";

/** The two reasons the scorer can send when the operator closes a game. */
export type FinishReason = Exclude<FinishMode, "blocked">;

/** Which ending the current state and rule profile allow. */
export function finishMode(state: GameState, rules: EffectiveRules): FinishMode {
  return domainFinishMode(state, rules);
}

function halfLabel(half: GameState["half"], t?: Translate): string {
  return localized(
    t,
    `scorer.half.${half}`,
    half === "top" ? "alta" : "baja",
  ).toLowerCase();
}

function situation(state: GameState, t?: Translate): string {
  return localized(
    t,
    "scorer.finish.situation",
    `Entrada ${state.inning} · ${halfLabel(state.half)}. Marcador: visitante ${state.score.away} — local ${state.score.home}.`,
    {
      inning: state.inning,
      half: halfLabel(state.half, t),
      away: state.score.away,
      home: state.score.home,
    },
  );
}

/** Dialog heading for the ending the state allows. */
export function finishTitle(mode: FinishMode, t?: Translate): string {
  switch (mode) {
    case "completed":
      return localized(t, "scorer.finish.title.completed", "Finalizar juego");
    case "shortened":
      return localized(
        t,
        "scorer.finish.title.shortened",
        "Finalizar como juego corto",
      );
    default:
      return localized(
        t,
        "scorer.finish.title.blocked",
        "Todavía no se puede finalizar",
      );
  }
}

/**
 * Translates the domain's blockers into the scorer's language. The domain owns
 * the thresholds; this only maps each reason to copy with the configured
 * regulation and minimum innings.
 */
function blockerText(reason: string, rules: EffectiveRules, t?: Translate): string {
  const regulation = regulationInnings(rules);
  if (reason.startsWith("Regulation is not complete")) {
    return localized(
      t,
      "scorer.finish.reason.regulation",
      `Faltan entradas de regulación (${regulation}).`,
      { regulation },
    );
  }
  if (reason.startsWith("The game is tied; extra innings")) {
    return localized(
      t,
      "scorer.finish.reason.tie",
      "El juego está empatado; hacen falta entradas extra.",
    );
  }
  if (reason.startsWith("The game is tied")) {
    return localized(
      t,
      "scorer.finish.reason.tieAllowed",
      "El juego está empatado y las reglas permiten cerrarlo así; regístralo como juego corto.",
    );
  }
  if (reason.startsWith("The home team must bat")) {
    return localized(
      t,
      "scorer.finish.reason.homeMustBat",
      "El equipo local todavía debe batear.",
    );
  }
  if (reason.startsWith("No half inning has been completed")) {
    return localized(
      t,
      "scorer.finish.reason.noHalf",
      "Todavía no se ha cerrado media entrada.",
    );
  }
  if (reason.startsWith("A shortened game needs at least")) {
    return localized(
      t,
      "scorer.finish.reason.minimum",
      `Un juego corto necesita al menos ${rules.minimumInnings} entradas oficiales.`,
      { minimum: rules.minimumInnings },
    );
  }
  if (reason.startsWith("A shortened game cannot end in a tie")) {
    return localized(
      t,
      "scorer.finish.reason.tiedShortened",
      "Un juego corto no puede terminar empatado.",
    );
  }
  return localized(
    t,
    "scorer.finish.reason.generic",
    "El juego todavía no puede cerrarse.",
  );
}

/**
 * Dialog body. Always states the current inning, half and score, so the
 * operator sees exactly what is being closed before confirming. A blocked
 * ending lists the domain's reasons instead of a fixed innings threshold.
 */
export function finishExplanation(
  state: GameState,
  mode: FinishMode,
  rules: EffectiveRules,
  t?: Translate,
): string {
  const situationText = situation(state, t);
  switch (mode) {
    case "completed":
      return localized(
        t,
        "scorer.finish.explanation.completed",
        `${situationText} El juego llegó al final reglamentario; el marcador queda cerrado y no admite más jugadas.`,
        { situation: situationText },
      );
    case "shortened":
      return localized(
        t,
        "scorer.finish.explanation.shortened",
        `${situationText} El juego no ha llegado a las entradas de regulación (ni a media entrada con el equipo local por delante). Si lo cierras como juego corto, el resultado es definitivo y cuenta en la clasificación.`,
        { situation: situationText },
      );
    default: {
      const reasons = finishEligibility(state, rules).reasons
        .map((reason) => blockerText(reason, rules, t))
        .join(" ");
      return localized(
        t,
        "scorer.finish.explanation.blocked",
        `${situationText} ${reasons}`,
        { situation: situationText, reasons },
      );
    }
  }
}
