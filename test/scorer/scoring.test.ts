import { foldGame, initialState, type GameState } from "@olb/contract/domain";
import { describe, expect, it } from "vitest";
import { ballInPlay, gameStart } from "../../src/lib/scorer/events";
import { outcome, type OutcomeCode } from "../../src/lib/scorer/scoring";
import type { Lineup, Player } from "../../src/lib/scorer/types";
import { uuid7 } from "../../src/lib/scorer/uuid7";

const gameId = uuid7();

function lineup(team: "home" | "away"): Lineup {
  const positions: Player["position"][] = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
  const players: Player[] = positions.map((position, index) => ({
    id: uuid7(),
    name: `${team} ${index + 1}`,
    position,
    battingSlot: index + 1,
  }));
  return { team, players, pitcherId: players[0]!.id };
}

const home = lineup("home");
const away = lineup("away");
const batter = away.players[0]!;
const second = away.players[1]!;
const third = away.players[2]!;
const fourth = away.players[3]!;

function stateWith(loaded: boolean): GameState {
  return {
    ...initialState,
    status: "live",
    bases: loaded
      ? { first: second.id, second: third.id, third: fourth.id }
      : { first: null, second: null, third: null },
  };
}

describe("outcome", () => {
  it("turns out into a 6-3 grounder with a putout and an assist", () => {
    const payload = outcome(stateWith(false), "out", batter, home.players);

    expect(payload.code).toBe("6-3/G");
    expect(payload.runnersAdvanced).toBeUndefined();
    expect(payload.fielders?.map((fielder) => fielder.role)).toEqual(["putout", "assist"]);
    expect(payload.fielders?.[0]?.player).toBe(home.players[5]!.id);
    expect(payload.fielders?.[1]?.player).toBe(home.players[2]!.id);
  });

  const expectations: Record<
    Exclude<OutcomeCode, "out" | "DP" | "SAC">,
    { code: string; on: string; emptyAdvances: number; loadedAdvances: number; runs: number }
  > = {
    "1B": { code: "S8", on: "hit", emptyAdvances: 1, loadedAdvances: 4, runs: 1 },
    "2B": { code: "D8", on: "hit", emptyAdvances: 1, loadedAdvances: 4, runs: 2 },
    "3B": { code: "T8", on: "hit", emptyAdvances: 1, loadedAdvances: 4, runs: 3 },
    HR: { code: "HR", on: "hit", emptyAdvances: 1, loadedAdvances: 4, runs: 4 },
    E: { code: "E6", on: "error", emptyAdvances: 1, loadedAdvances: 4, runs: 1 },
    FC: { code: "FC6", on: "other", emptyAdvances: 1, loadedAdvances: 4, runs: 1 },
  };

  for (const [code, expected] of Object.entries(expectations) as Array<
    [
      Exclude<OutcomeCode, "out" | "DP" | "SAC">,
      (typeof expectations)[Exclude<OutcomeCode, "out" | "DP" | "SAC">],
    ]
  >) {
    it(`records ${code} from empty bases`, () => {
      const payload = outcome(stateWith(false), code, batter, home.players);
      const advances = payload.runnersAdvanced ?? [];

      expect(payload.code).toBe(expected.code);
      expect(advances).toHaveLength(expected.emptyAdvances);
      expect(advances.every((advance) => advance.on === expected.on)).toBe(true);
      const emptyRuns = code === "HR" ? 1 : 0;
      expect(advances.filter((advance) => advance.to === "H")).toHaveLength(emptyRuns);
      expect(payload.runsBattedIn).toBe(emptyRuns);
    });

    it(`records ${code} with loaded bases`, () => {
      const payload = outcome(stateWith(true), code, batter, home.players);
      const advances = payload.runnersAdvanced ?? [];

      expect(advances).toHaveLength(expected.loadedAdvances);
      expect(advances.every((advance) => advance.on === expected.on)).toBe(true);
      expect(advances.filter((advance) => advance.to === "H")).toHaveLength(expected.runs);
      expect(payload.runsBattedIn).toBe(
        code === "E" || code === "FC" ? 0 : expected.runs,
      );
    });
  }

  it("records a double play with two putouts and clears the lead runner", () => {
    const defence = [
      { id: home.players[5]!.id, name: "SS", position: "6" as const, battingSlot: 6 },
      { id: home.players[3]!.id, name: "2B", position: "4" as const, battingSlot: 4 },
      { id: home.players[2]!.id, name: "1B", position: "3" as const, battingSlot: 3 },
    ];
    const payload = outcome(stateWith(true), "DP", batter, defence);

    expect(payload.code).toBe("6(1)3/GDP");
    expect(payload.fielders?.filter((fielder) => fielder.role === "putout")).toHaveLength(2);
    expect(payload.runnersAdvanced?.[0]).toMatchObject({ from: "1", to: "B" });
  });

  it("advances every runner one base on a sacrifice", () => {
    const payload = outcome(stateWith(true), "SAC", batter, home.players);
    const advances = payload.runnersAdvanced ?? [];

    expect(payload.code).toBe("1-3/SH");
    expect(advances).toHaveLength(3);
    expect(advances.every((advance) => advance.on === "sacrifice")).toBe(true);
    expect(advances.find((advance) => advance.from === "3")?.to).toBe("H");
    expect(payload.runsBattedIn).toBe(0);
  });

  it("moves the batter to the base the hit asks for", () => {
    expect(outcome(stateWith(false), "1B", batter).runnersAdvanced?.[0]?.to).toBe("1");
    expect(outcome(stateWith(false), "2B", batter).runnersAdvanced?.[0]?.to).toBe("2");
    expect(outcome(stateWith(false), "3B", batter).runnersAdvanced?.[0]?.to).toBe("3");
    expect(outcome(stateWith(false), "HR", batter).runnersAdvanced?.[0]?.to).toBe("H");
  });

  it("scores the game state the payload describes", () => {
    const empty = stateWith(false);
    const single = foldGame(
      [gameStart(gameId, 0), ballInPlay(gameId, 1, outcome(empty, "1B", batter, home.players))],
    );
    expect(single.bases.first).toBe(batter.id);
    expect(single.score.away).toBe(0);

    const loaded = foldGame([
      gameStart(gameId, 0),
      ballInPlay(gameId, 1, outcome(stateWith(true), "HR", batter, home.players)),
    ]);
    expect(loaded.score.away).toBe(4);
    expect(loaded.bases).toEqual({ first: null, second: null, third: null });
  });
});
