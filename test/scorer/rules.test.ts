import { initialState, type GameState } from "@olb/contract/domain";
import { describe, expect, it } from "vitest";
import { validateLineup } from "../../src/lib/scorer/lineup";
import {
  courtesyRunnerOptions,
  DEFAULT_RULES,
  normalizeRules,
  validateRules,
  type RulesProfile,
} from "../../src/lib/scorer/rules";
import type { Lineup, Player } from "../../src/lib/scorer/types";
import { uuid7 } from "../../src/lib/scorer/uuid7";

function state(overrides: Partial<GameState> = {}): GameState {
  return {
    ...initialState,
    status: "live",
    ...overrides,
    count: overrides.count ?? { balls: 0, strikes: 0 },
    bases: overrides.bases ?? { first: null, second: null, third: null },
    score: overrides.score ?? { home: 0, away: 0 },
  };
}

function rules(overrides: Partial<RulesProfile> = {}): RulesProfile {
  return { ...DEFAULT_RULES, ...overrides };
}

function player(id: string, slot: number, position: Player["position"]): Player {
  return { id, name: `Jugador ${slot}`, position, battingSlot: slot };
}

function lineup(): Lineup {
  const players = ["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((position, index) =>
    player(uuid7(), index + 1, position as Player["position"]),
  );
  return { team: "away", players, pitcherId: players[0]!.id };
}

describe("DEFAULT_RULES and normalizeRules", () => {
  it("uses the flat domain defaults", () => {
    expect(DEFAULT_RULES).toEqual({
      innings: 9,
      mercy: false,
      inningLimit: null,
      dh: true,
      courtesyRunner: false,
      pitchLimit: null,
      extraInningsPlacedRunner: false,
      mercyRuns: 10,
      mercyAfterInning: 5,
      extraInnings: true,
      minimumInnings: 5,
      allowTies: false,
    });
  });

  it("fills a missing profile with the defaults", () => {
    expect(normalizeRules(undefined)).toEqual(DEFAULT_RULES);
    expect(normalizeRules(null)).toEqual(DEFAULT_RULES);
  });

  it("normalizes the legacy nested scorer profile", () => {
    expect(
      normalizeRules({
        innings: 7,
        mercy: { enabled: true, runs: 8, afterInning: 4 },
        extraInnings: { enabled: false, placedRunner: true },
      }),
    ).toEqual({
      ...DEFAULT_RULES,
      innings: 7,
      mercy: true,
      mercyRuns: 8,
      mercyAfterInning: 4,
      extraInnings: false,
      extraInningsPlacedRunner: true,
    });
  });
});

describe("validateRules", () => {
  it("accepts the defaults and null limits", () => {
    expect(validateRules(DEFAULT_RULES)).toEqual([]);
    expect(validateRules(rules({ inningLimit: 7, pitchLimit: 80 }))).toEqual([]);
  });

  it("reports every out-of-range field in Spanish", () => {
    const errors = validateRules({
      ...DEFAULT_RULES,
      innings: 13,
      mercy: true,
      mercyRuns: 31,
      mercyAfterInning: 0,
      inningLimit: 0,
      pitchLimit: 301,
    });

    expect(errors).toContain("Las entradas deben ser un número entero entre 1 y 12.");
    expect(errors).toContain(
      "La diferencia de misericordia debe ser un número entero entre 1 y 30.",
    );
    expect(errors).toContain("La misericordia debe empezar en una entrada entre 1 y 12.");
    expect(errors).toContain(
      "El límite de entradas debe ser nulo o un entero entre 1 y 12.",
    );
    expect(errors).toContain(
      "El límite de lanzamientos debe ser nulo o un entero entre 1 y 300.",
    );
  });
});

describe("courtesyRunnerOptions", () => {
  it("lists occupied bases and excludes runners on base and the batter", () => {
    const team = lineup();
    const onFirst = team.players[0]!;
    const onThird = team.players[1]!;
    const currentBatter = team.players[2]!;

    const options = courtesyRunnerOptions(
      state({
        bases: { first: onFirst.id, second: null, third: onThird.id },
      }),
      team,
      currentBatter.id,
    );

    expect(options.map((option) => option.from)).toEqual(["1", "3"]);
    const eligible = options[0]!.replacements.map((entry) => entry.id);
    expect(eligible).not.toContain(onFirst.id);
    expect(eligible).not.toContain(onThird.id);
    expect(eligible).not.toContain(currentBatter.id);
    expect(eligible).toHaveLength(6);
  });

  it("returns no bases when the bases are empty", () => {
    expect(courtesyRunnerOptions(state(), lineup())).toEqual([]);
  });
});

describe("validateLineup with rules", () => {
  it("rejects a DH when the profile disables it", () => {
    const team = lineup();
    const withDh: Lineup = {
      ...team,
      players: [
        ...team.players.slice(0, 8),
        player(uuid7(), 9, "DH"),
      ],
      pitcherId: uuid7(),
    };

    expect(validateLineup(withDh, { ...DEFAULT_RULES, dh: false })).toContain(
      "El bateador designado no está permitido con las reglas actuales.",
    );
    expect(validateLineup(withDh, DEFAULT_RULES)).toEqual([]);
  });
});
