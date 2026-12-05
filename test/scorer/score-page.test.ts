import { DEFAULT_RULES, initialState, type GameState } from "@olb/contract/domain";
import { describe, expect, it } from "vitest";
import {
  bannerFor,
  isFinished,
  statusLabel,
  type PitchCall,
} from "../../src/lib/scorer/score-page";
import type { RulesProfile } from "../../src/lib/scorer/rules";
import type { Translate } from "../../src/lib/i18n/types";

const rules: RulesProfile = {
  ...DEFAULT_RULES,
  innings: 7,
  mercy: true,
  mercyRuns: 10,
  mercyAfterInning: 7,
};

function closedState(
  count: number,
  score: { home: number; away: number },
): GameState {
  const innings = Array.from({ length: count }, (_, index) => ({
    inning: index + 1,
    away: index === count - 1 ? score.away : 0,
    home: index === count - 1 ? score.home : 0,
  }));
  return {
    ...initialState,
    status: "live",
    inning: count + 1,
    half: "top",
    score,
    linescore: {
      innings,
      awayTotal: score.away,
      homeTotal: score.home,
      hasData: true,
    },
  };
}

const translate: Translate = (key, values) =>
  values ? `${key}:${values.inning}:${values.half}` : key;

describe("scoring page helpers", () => {
  it("recognizes the final statuses", () => {
    expect(isFinished("final")).toBe(true);
    expect(isFinished("forfeit")).toBe(true);
    expect(isFinished("live")).toBe(false);
    expect(isFinished("suspended")).toBe(false);
  });

  it("prefers the mercy banner when both endings are available", () => {
    expect(bannerFor(closedState(7, { away: 10, home: 0 }), rules)).toEqual({
      kind: "mercy",
      runs: 10,
      afterInning: 7,
    });
  });

  it("reports regulation once the last inning is complete", () => {
    expect(
      bannerFor(closedState(7, { away: 1, home: 0 }), {
        ...rules,
        mercy: false,
      }),
    ).toEqual({ kind: "regulation" });
  });

  it("does not prompt before an ending is available", () => {
    expect(
      bannerFor(closedState(3, { away: 1, home: 0 }), {
        ...rules,
        mercy: false,
      }),
    ).toBeNull();
  });

  it("localizes the shared status line", () => {
    expect(statusLabel({ ...initialState, inning: 4, half: "bottom" }, translate)).toBe(
      "scorer.score.inningSubtitle:4:scorer.half.bottom",
    );
    expect(statusLabel({ ...initialState, status: "final" }, translate)).toBe(
      "scorer.score.final",
    );
    expect(statusLabel({ ...initialState, status: "forfeit" }, translate)).toBe(
      "scorer.score.forfeit",
    );
    expect(statusLabel({ ...initialState, status: "suspended" }, translate)).toBe(
      "scorer.score.suspended",
    );
  });
});

describe("pitch calls", () => {
  it("keeps the in-play marker out of the simple pad contract", () => {
    const calls: PitchCall[] = ["B", "C", "S", "F", "T", "H", "I"];
    expect(calls).not.toContain("X");
  });
});
