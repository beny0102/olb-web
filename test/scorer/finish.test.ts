import {
  DEFAULT_RULES,
  finishEligibility,
  initialState,
  type GameState,
} from "@olb/contract/domain";
import { describe, expect, it } from "vitest";
import {
  finishExplanation,
  finishMode,
  finishTitle,
} from "../../src/lib/scorer/finish";
import type { RulesProfile } from "../../src/lib/scorer/rules";

function rows(
  count: number,
  score: { home: number; away: number },
  topOnly = false,
): GameState["linescore"]["innings"] {
  const innings: GameState["linescore"]["innings"] = Array.from(
    { length: count },
    (_, index) => ({
      inning: index + 1,
      away: 0,
      home: 0,
    }),
  );
  if (topOnly && innings.length > 0) {
    innings[innings.length - 1] = {
      inning: innings.length,
      away: score.away,
      home: null,
    };
  }
  return innings;
}

function state(
  closed: number,
  score: { home: number; away: number },
  options: { topOnly?: boolean; inning?: number; half?: GameState["half"] } = {},
): GameState {
  const innings = rows(closed, score, options.topOnly);
  return {
    ...initialState,
    status: "live",
    inning: options.inning ?? closed + 1,
    half: options.half ?? "top",
    score,
    linescore: {
      innings,
      awayTotal: score.away,
      homeTotal: score.home,
      hasData: innings.length > 0,
    },
  };
}

function rules(overrides: Partial<RulesProfile> = {}): RulesProfile {
  return { ...DEFAULT_RULES, ...overrides };
}

describe("finishMode", () => {
  it("completes after nine full innings with a winner", () => {
    expect(finishMode(state(9, { home: 5, away: 3 }), rules())).toBe("completed");
  });

  it("completes after 8.5 innings when the home team is ahead", () => {
    expect(
      finishMode(
        state(9, { home: 4, away: 2 }, { topOnly: true, inning: 9, half: "bottom" }),
        rules(),
      ),
    ).toBe("completed");
  });

  it("completes a walk-off in the bottom of the ninth", () => {
    expect(
      finishMode(
        state(9, { home: 3, away: 2 }, { inning: 9, half: "bottom" }),
        rules(),
      ),
    ).toBe("completed");
  });

  it("blocks a tie after nine innings", () => {
    expect(finishMode(state(9, { home: 3, away: 3 }), rules())).toBe("blocked");
  });

  it("blocks completing from the top of the ninth", () => {
    const open = state(8, { home: 0, away: 1 }, { inning: 9, half: "top" });
    expect(finishEligibility(open, rules()).canComplete).toBe(false);
  });

  it("shortens after six full innings", () => {
    expect(finishMode(state(6, { home: 1, away: 3 }), rules())).toBe("shortened");
  });

  it("shortens after 4.5 innings when the home team is ahead", () => {
    expect(
      finishMode(
        state(5, { home: 2, away: 1 }, { topOnly: true, inning: 5, half: "bottom" }),
        rules(),
      ),
    ).toBe("shortened");
  });

  it("blocks shortening during the top of the fifth", () => {
    expect(
      finishMode(state(4, { home: 1, away: 0 }, { inning: 5, half: "top" }), rules()),
    ).toBe("blocked");
  });

  it("blocks shortening below the minimum", () => {
    expect(
      finishMode(state(4, { home: 1, away: 0 }, { inning: 5, half: "bottom" }), rules()),
    ).toBe("blocked");
  });

  it("completes a custom seven-inning game once regulation is closed", () => {
    expect(
      finishMode(state(7, { home: 2, away: 1 }), rules({ innings: 7 })),
    ).toBe("completed");
  });

  it("shortens a custom seven-inning game after six full innings", () => {
    expect(
      finishMode(state(6, { home: 1, away: 2 }), rules({ innings: 7 })),
    ).toBe("shortened");
  });

  it("applies the configured mercy threshold before the minimum", () => {
    expect(
      finishMode(
        state(4, { home: 10, away: 0 }, { inning: 5, half: "bottom" }),
        rules({ mercy: true, mercyRuns: 10, mercyAfterInning: 4 }),
      ),
    ).toBe("shortened");
  });
});

describe("finish copy", () => {
  const current = state(6, { home: 3, away: 1 }, { inning: 6, half: "top" });

  it("titles each ending", () => {
    expect(finishTitle("completed")).toBe("Finalizar juego");
    expect(finishTitle("shortened")).toBe("Finalizar como juego corto");
    expect(finishTitle("blocked")).toBe("Todavía no se puede finalizar");
  });

  it("states the inning, half and score in every explanation", () => {
    for (const mode of ["completed", "shortened", "blocked"] as const) {
      const text = finishExplanation(current, mode, rules());
      expect(text).toContain("Entrada 6 · alta");
      expect(text).toContain("visitante 1 — local 3");
    }
  });

  it("explains the shortened ending without hardcoding nine innings", () => {
    const text = finishExplanation(current, "shortened", rules());
    expect(text).toContain("entradas de regulación");
    expect(text).toContain("juego corto");
  });

  it("lists the domain blockers for a blocked ending", () => {
    const early = state(4, { home: 1, away: 0 }, { inning: 5, half: "top" });
    const text = finishExplanation(early, "blocked", rules());
    expect(text).toContain("entradas de regulación");
    expect(text).toContain("al menos 5");
  });
});
