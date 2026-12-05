import { batterAt as lineupBatterAt } from "@olb/contract/domain";
import type { Translate } from "@/lib/i18n/types";
import { localized } from "./messages";
import { DEFAULT_RULES, type RulesProfile } from "./rules";
import type { FieldingPosition, Lineup, Player } from "./types";

const DEFENSIVE_POSITIONS: FieldingPosition[] = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
];

/**
 * The position for a newly added batter. A free defensive position wins so an
 * expanded lineup never opens with duplicates. Once all nine are taken the
 * batter becomes the DH, and any further one is a pinch hitter: unlike the DH,
 * PH and PR may repeat, so the editor never assigns a second designated hitter.
 */
export function nextBatterPosition(
  players: readonly Pick<Player, "position">[],
): FieldingPosition {
  const used = new Set(players.map((player) => player.position));
  const free = DEFENSIVE_POSITIONS.find((position) => !used.has(position));
  if (free) return free;
  if (!used.has("DH")) return "DH";
  return "PH";
}

/** The batters in plate-appearance order. */
export function battingOrder(lineup: Lineup): Player[] {
  return [...lineup.players].sort((a, b) => a.battingSlot - b.battingSlot);
}

/**
 * The batter for a zero-based plate appearance. The shared domain rotates
 * through the whole order, whether it has 9, 10, 11 or 12 hitters.
 */
export function batterAt(lineup: Lineup, plateAppearance: number): Player | null {
  const order = battingOrder(lineup);
  if (order.length === 0) return null;
  const playerId = lineupBatterAt(
    {
      battingOrder: order.map((player) => ({
        player: player.id,
        position:
          player.position === "PH" || player.position === "PR"
            ? "DH"
            : player.position,
      })),
    },
    plateAppearance,
  );
  return order.find((player) => player.id === playerId) ?? null;
}

/** The player currently playing a fielding position, or null when empty. */
export function fielderAt(
  lineup: Lineup,
  position: FieldingPosition,
): Player | null {
  return lineup.players.find((player) => player.position === position) ?? null;
}

/**
 * Human-readable validation. A lineup is ready to score when this returns an
 * empty list; the pitcher either bats or the lineup carries a DH.
 */
export function validateLineup(
  lineup: Lineup,
  rules: RulesProfile = DEFAULT_RULES,
  t?: Translate,
): string[] {
  const errors: string[] = [];
  const players = lineup.players;

  if (players.length < 9 || players.length > 12) {
    errors.push(
      localized(
        t,
        "scorer.lineup.error.count",
        "La alineación debe tener entre 9 y 12 jugadores.",
      ),
    );
  }

  if (new Set(players.map((player) => player.id)).size !== players.length) {
    errors.push(
      localized(t, "scorer.lineup.error.duplicatePlayers", "Hay jugadores repetidos en la alineación."),
    );
  }

  if (players.some((player) => player.name.trim() === "")) {
    errors.push(
      localized(t, "scorer.lineup.error.missingName", "Cada jugador necesita un nombre."),
    );
  }

  const slots = players.map((player) => player.battingSlot);
  if (slots.some((slot) => !Number.isInteger(slot) || slot < 1 || slot > 12)) {
    errors.push(
      localized(
        t,
        "scorer.lineup.error.slotRange",
        "Los turnos al bate deben ser números enteros del 1 al 12.",
      ),
    );
  }
  if (new Set(slots).size !== slots.length) {
    errors.push(
      localized(t, "scorer.lineup.error.duplicateSlots", "Hay turnos al bate repetidos."),
    );
  }

  const positionCounts = new Map<FieldingPosition, number>();
  for (const player of players) {
    positionCounts.set(player.position, (positionCounts.get(player.position) ?? 0) + 1);
  }
  for (const [position, count] of positionCounts) {
    if (count > 1 && position !== "PH" && position !== "PR") {
      errors.push(
        localized(
          t,
          "scorer.lineup.error.duplicatePosition",
          `Hay ${count} jugadores en la posición ${position}. Cada posición defensiva y el bateador designado admiten un solo jugador.`,
          { position, count },
        ),
      );
    }
  }

  const hasDesignatedHitter = players.some((player) => player.position === "DH");
  if (!rules.dh && hasDesignatedHitter) {
    errors.push(
      localized(
        t,
        "scorer.lineup.error.dhNotAllowed",
        "El bateador designado no está permitido con las reglas actuales.",
      ),
    );
  }

  if (lineup.pitcherId.trim() === "") {
    errors.push(
      localized(t, "scorer.lineup.error.missingPitcher", "Falta el pitcher de la alineación."),
    );
  } else {
    const pitcherInOrder = players.some((player) => player.id === lineup.pitcherId);
    if (!pitcherInOrder && !hasDesignatedHitter) {
      errors.push(
        localized(
          t,
          "scorer.lineup.error.pitcherOrDh",
          "El pitcher debe estar en el orden al bate o la alineación debe usar bateador designado (DH).",
        ),
      );
    }
  }

  return errors;
}
