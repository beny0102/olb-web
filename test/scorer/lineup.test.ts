import { describe, expect, it } from "vitest";
import type { Lineup, Player } from "../../src/lib/scorer/types";
import {
  batterAt,
  battingOrder,
  fielderAt,
  nextBatterPosition,
  validateLineup,
} from "../../src/lib/scorer/lineup";

function player(id: string, slot: number, position: Player["position"]): Player {
  return { id, name: `Jugador ${id}`, position, battingSlot: slot };
}

const players = [
  player("p1", 1, "1"),
  player("p2", 2, "2"),
  player("p3", 3, "3"),
  player("p4", 4, "4"),
  player("p5", 5, "5"),
  player("p6", 6, "6"),
  player("p7", 7, "7"),
  player("p8", 8, "8"),
  player("p9", 9, "9"),
];

const lineup: Lineup = { team: "away", players, pitcherId: "p1" };

describe("battingOrder", () => {
  it("sorts by batting slot", () => {
    const shuffled: Lineup = { ...lineup, players: [...players].reverse() };
    expect(battingOrder(shuffled).map((entry) => entry.id)).toEqual([
      "p1",
      "p2",
      "p3",
      "p4",
      "p5",
      "p6",
      "p7",
      "p8",
      "p9",
    ]);
  });
});

describe("batterAt", () => {
  it("wraps every nine plate appearances", () => {
    expect(batterAt(lineup, 0)?.id).toBe("p1");
    expect(batterAt(lineup, 8)?.id).toBe("p9");
    expect(batterAt(lineup, 9)?.id).toBe("p1");
    expect(batterAt(lineup, 10)?.id).toBe("p2");
  });

  it("returns null for an empty lineup", () => {
    expect(batterAt({ ...lineup, players: [] }, 0)).toBeNull();
  });

  it("rotates through ten, eleven and twelve hitters", () => {
    for (const count of [10, 11, 12]) {
      const extended: Lineup = {
        ...lineup,
        players: [
          ...players.slice(0, 8),
          ...Array.from({ length: count - 8 }, (_, index) =>
            player(`extra-${count}-${index + 9}`, index + 9, index === 0 ? "9" : "PH"),
          ),
        ],
        pitcherId: "p1",
      };
      expect(validateLineup(extended)).toEqual([]);
      expect(batterAt(extended, count)?.id).toBe("p1");
      expect(batterAt(extended, count - 1)?.id).toBe(`extra-${count}-${count}`);
    }
  });
});

describe("fielderAt", () => {
  it("finds the player at a fielding position", () => {
    expect(fielderAt(lineup, "8")?.id).toBe("p8");
    expect(fielderAt(lineup, "DH")).toBeNull();
  });
});

describe("validateLineup", () => {
  it("accepts a complete lineup with the pitcher batting", () => {
    expect(validateLineup(lineup)).toEqual([]);
  });

  it("accepts a pitcher outside the order when there is a DH", () => {
    const dh: Lineup = {
      ...lineup,
      players: [
        ...players.slice(0, 8),
        player("dh", 9, "DH"),
      ],
      pitcherId: "pitcher-outside",
    };
    expect(validateLineup(dh)).toEqual([]);
  });

  it("reports missing players, duplicates, bad slots and the pitcher rule", () => {
    const broken: Lineup = {
      ...lineup,
      players: [
        player("p1", 1, "1"),
        player("p1", 2, "2"),
        player("p3", 0, "3"),
        player("p4", 4, "4"),
      ],
      pitcherId: "nobody",
    };

    const errors = validateLineup(broken);
    expect(errors).toContain("La alineación debe tener entre 9 y 12 jugadores.");
    expect(errors).toContain("Hay jugadores repetidos en la alineación.");
    expect(errors).toContain("Los turnos al bate deben ser números enteros del 1 al 12.");
    expect(errors).toContain(
      "El pitcher debe estar en el orden al bate o la alineación debe usar bateador designado (DH).",
    );
  });

  it("reports an empty pitcher", () => {
    expect(validateLineup({ ...lineup, pitcherId: "" })).toContain(
      "Falta el pitcher de la alineación.",
    );
  });

  it("rejects two players sharing a defensive position or the DH", () => {
    const duplicated: Lineup = {
      ...lineup,
      players: [...players.slice(0, 8), player("dh1", 9, "DH"), player("dh2", 10, "DH")],
    };
    expect(validateLineup(duplicated)).toContain(
      "Hay 2 jugadores en la posición DH. Cada posición defensiva y el bateador designado admiten un solo jugador.",
    );

    const twoShortstops: Lineup = {
      ...lineup,
      players: [...players.slice(0, 5), player("ss1", 6, "6"), player("ss2", 7, "6")],
    };
    expect(validateLineup(twoShortstops)).toContain(
      "Hay 2 jugadores en la posición 6. Cada posición defensiva y el bateador designado admiten un solo jugador.",
    );
  });

  it("allows repeated pinch hitters and pinch runners", () => {
    const pinchHitters: Lineup = {
      ...lineup,
      players: [
        ...players,
        player("ph1", 10, "PH"),
        player("ph2", 11, "PH"),
        player("pr1", 12, "PR"),
      ],
    };
    expect(validateLineup(pinchHitters)).toEqual([]);
  });
});

describe("nextBatterPosition", () => {
  it("uses the first unused defensive position", () => {
    expect(nextBatterPosition(players.slice(0, 3))).toBe("4");
  });

  it("assigns the DH once all nine positions are taken", () => {
    expect(nextBatterPosition(players)).toBe("DH");
  });

  it("never assigns a second DH", () => {
    const withDh = [...players, player("dh", 10, "DH")];
    expect(nextBatterPosition(withDh)).toBe("PH");
    expect(nextBatterPosition([...withDh, player("ph", 11, "PH")])).toBe("PH");
  });
});
