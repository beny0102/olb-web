import type { GameState } from "@olb/contract/domain";
import type { BallInPlayInput, FielderCredit, RunnerAdvance } from "./events";
import type { Player, Lineup } from "./types";

export type OutcomeCode = "out" | "1B" | "2B" | "3B" | "HR" | "E" | "FC" | "DP" | "SAC";

function occupiedRunners(state: GameState): Array<{ player: string; from: "1" | "2" | "3" }> {
  const runners: Array<{ player: string; from: "1" | "2" | "3" }> = [];
  if (state.bases.first) runners.push({ player: state.bases.first, from: "1" });
  if (state.bases.second) runners.push({ player: state.bases.second, from: "2" });
  if (state.bases.third) runners.push({ player: state.bases.third, from: "3" });
  return runners;
}

function destination(base: "1" | "2" | "3", gained: number): "1" | "2" | "3" | "H" {
  const value = Number(base) + gained;
  if (value >= 4) return "H";
  return String(value) as "1" | "2" | "3";
}

/**
 * Advances every runner and the batter by the same number of bases. Runners
 * that reach home are counted as runs and as RBI for a hit.
 */
function hitAdvances(
  state: GameState,
  batterId: string,
  gained: number,
): { runnersAdvanced: RunnerAdvance[]; runs: number } {
  const runnersAdvanced: RunnerAdvance[] = [
    { player: batterId, from: "B", to: destination("1", gained - 1), on: "hit" },
  ];

  for (const runner of occupiedRunners(state)) {
    runnersAdvanced.push({
      player: runner.player,
      from: runner.from,
      to: destination(runner.from, gained),
      on: "hit",
    });
  }

  const runs = runnersAdvanced.filter((advance) => advance.to === "H").length;
  return { runnersAdvanced, runs };
}

function firstAt(
  fielders: readonly Player[],
  position: Player["position"],
): Player | undefined {
  return fielders.find((fielder) => fielder.position === position);
}

function fieldersOf(fielders: readonly Player[] | Lineup): readonly Player[] {
  return "players" in fielders ? fielders.players : fielders;
}

function outFielders(fielders: readonly Player[]): FielderCredit[] {
  const shortstop = firstAt(fielders, "6") ?? fielders[0];
  const firstBase = firstAt(fielders, "3");
  const credits: FielderCredit[] = [];

  if (shortstop) {
    credits.push({ player: shortstop.id, role: "putout" });
  }
  if (firstBase && firstBase.id !== shortstop?.id) {
    credits.push({ player: firstBase.id, role: "assist" });
  }

  return credits;
}

/**
 * The payload for one tap on the outcome pad.
 *
 * `out` is a 6-3 grounder; hits use the centre-field code and move everybody
 * the same number of bases; an error or a fielder's choice keeps the batter
 * at first and moves each runner one base without an RBI.
 */
export function outcome(
  state: GameState,
  code: OutcomeCode,
  batter: Player | string,
  fielders: readonly Player[] | Lineup = [],
): BallInPlayInput {
  const batterId = typeof batter === "string" ? batter : batter.id;

  if (code === "out") {
    return {
      batter: batterId,
      code: "6-3/G",
      runsBattedIn: 0,
      fielders: outFielders(fieldersOf(fielders)),
    };
  }

  if (code === "DP") {
    const defence = fieldersOf(fielders);
    const shortstop = firstAt(defence, "6") ?? defence[0];
    const secondBase = firstAt(defence, "4");
    const firstBase = firstAt(defence, "3");
    const credits: FielderCredit[] = [];

    if (shortstop) credits.push({ player: shortstop.id, role: "putout" });
    if (firstBase && firstBase.id !== shortstop?.id) {
      credits.push({ player: firstBase.id, role: "putout" });
    }
    if (secondBase && secondBase.id !== shortstop?.id && secondBase.id !== firstBase?.id) {
      credits.push({ player: secondBase.id, role: "assist" });
    }

    // The contract has no per-runner out flag. The two putouts carry the outs,
    // and `to: "B"` clears the lead runner's base without placing him again.
    const lead = state.bases.first;
    return {
      batter: batterId,
      code: "6(1)3/GDP",
      runsBattedIn: 0,
      fielders: credits,
      ...(lead === null
        ? {}
        : {
            runnersAdvanced: [
              { player: lead, from: "1", to: "B", on: "other" } as RunnerAdvance,
            ],
          }),
    };
  }

  if (code === "SAC") {
    const defence = fieldersOf(fielders);
    const firstBase = firstAt(defence, "3") ?? defence[0];
    const pitcher = firstAt(defence, "1");
    const credits: FielderCredit[] = [];
    if (firstBase) credits.push({ player: firstBase.id, role: "putout" });
    if (pitcher && pitcher.id !== firstBase?.id) {
      credits.push({ player: pitcher.id, role: "assist" });
    }

    const runnersAdvanced: RunnerAdvance[] = occupiedRunners(state).map((runner) => ({
      player: runner.player,
      from: runner.from,
      to: destination(runner.from, 1),
      on: "sacrifice",
    }));

    return {
      batter: batterId,
      code: "1-3/SH",
      runsBattedIn: 0,
      fielders: credits,
      ...(runnersAdvanced.length === 0 ? {} : { runnersAdvanced }),
    };
  }

  if (code === "E" || code === "FC") {
    const on: RunnerAdvance["on"] = code === "E" ? "error" : "other";
    const runnersAdvanced: RunnerAdvance[] = [
      { player: batterId, from: "B", to: "1", on },
      ...occupiedRunners(state).map((runner) => ({
        player: runner.player,
        from: runner.from,
        to: destination(runner.from, 1),
        on,
      })),
    ];

    return {
      batter: batterId,
      code: code === "E" ? "E6" : "FC6",
      runsBattedIn: 0,
      runnersAdvanced,
    };
  }

  if (code === "HR") {
    const runnersAdvanced: RunnerAdvance[] = [
      { player: batterId, from: "B", to: "H", on: "hit" },
      ...occupiedRunners(state).map((runner) => ({
        player: runner.player,
        from: runner.from,
        to: "H" as const,
        on: "hit" as const,
      })),
    ];

    return {
      batter: batterId,
      code: "HR",
      runsBattedIn: runnersAdvanced.length,
      runnersAdvanced,
    };
  }

  const gained = code === "1B" ? 1 : code === "2B" ? 2 : 3;
  const prefix = code === "1B" ? "S8" : code === "2B" ? "D8" : "T8";
  const { runnersAdvanced, runs } = hitAdvances(state, batterId, gained);

  return {
    batter: batterId,
    code: prefix,
    runsBattedIn: runs,
    runnersAdvanced,
  };
}
