import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { foldStored } from "@/lib/scorer/db";
import type { StoredEvent } from "@/lib/scorer/types";
import { deriveLinescore } from "@/lib/league";
import type { AnyEvent } from "@/lib/types";

const FIXTURES = fileURLToPath(new URL("../../olb-contract/fixtures/games/", import.meta.url));

interface Fixture {
  name: string;
  events: AnyEvent[];
  expected: {
    state?: unknown;
    linescore?: unknown;
  };
}

function fixtures(): { file: string; fixture: Fixture }[] {
  return readdirSync(FIXTURES)
    .filter((file) => file.endsWith(".json"))
    .sort()
    .map((file) => ({
      file,
      fixture: JSON.parse(readFileSync(`${FIXTURES}${file}`, "utf8")) as Fixture,
    }));
}

function subset(actual: unknown, expected: unknown, where: string): void {
  if (Array.isArray(expected)) {
    expect(Array.isArray(actual), `${where}: expected an array`).toBe(true);
    const items = actual as unknown[];
    expect(items.length, `${where}: array length`).toBe(expected.length);
    expected.forEach((item, index) => subset(items[index], item, `${where}[${index}]`));
    return;
  }
  if (expected !== null && typeof expected === "object") {
    expect(actual !== null && typeof actual === "object", `${where}: expected an object`).toBe(
      true,
    );
    const record = actual as Record<string, unknown>;
    for (const [key, value] of Object.entries(expected)) {
      expect(key in record, `${where}.${key}: missing`).toBe(true);
      subset(record[key], value, `${where}.${key}`);
    }
    return;
  }
  expect(actual, where).toEqual(expected);
}

describe("golden fixtures through the web code paths", () => {
  const cases = fixtures();

  it("finds the shared fixtures", () => {
    expect(cases.length).toBeGreaterThanOrEqual(28);
  });

  for (const { file, fixture } of cases) {
    it(file, () => {
      const stored: StoredEvent[] = fixture.events.map((event) => ({
        gameId: "golden",
        localSeq: event.seq,
        status: "synced",
        event,
      }));

      if (fixture.expected.state) {
        subset(foldStored(stored), fixture.expected.state, `${fixture.name}.state`);
      }
      if (fixture.expected.linescore) {
        subset(
          deriveLinescore(fixture.events),
          fixture.expected.linescore,
          `${fixture.name}.linescore`,
        );
      }
    });
  }
});
