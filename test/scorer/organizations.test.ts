import { describe, expect, it } from "vitest";
import type { Membership } from "@/lib/scorer/auth";
import { scoringOrganizationChoice } from "@/lib/scorer/organizations";

function membership(
  scopeId: string,
  role: Membership["role"],
  scopeType: Membership["scopeType"] = "organization",
): Membership {
  return {
    id: `m-${scopeId}-${role}`,
    userId: "u1",
    scopeType,
    scopeId,
    role,
    createdAt: "2026-01-01T00:00:00.000Z",
  };
}

describe("scoring organization choice", () => {
  it("prefers the additive server list and names it", () => {
    const choice = scoringOrganizationChoice(
      [
        { id: "org-a", name: "Liga Norte" },
        { id: "org-b", name: "Liga Sur" },
      ],
      [],
    );

    expect(choice).toEqual({
      options: [
        { id: "org-a", name: "Liga Norte" },
        { id: "org-b", name: "Liga Sur" },
      ],
      membershipIds: [],
      needsSelector: true,
      defaultId: "org-a",
    });
  });

  it("does not ask for a selector when the server returns one organisation", () => {
    const choice = scoringOrganizationChoice(
      [{ id: "org-a", name: "Liga Norte" }],
      [],
    );

    expect(choice.options).toHaveLength(1);
    expect(choice.needsSelector).toBe(false);
    expect(choice.defaultId).toBe("org-a");
  });

  it("falls back to direct scoring memberships when the field is absent", () => {
    const choice = scoringOrganizationChoice(undefined, [
      membership("org-a", "scorer"),
      membership("org-b", "team_admin"),
      membership("team-1", "scorer", "team_season"),
      membership("org-c", "scorer", "competition"),
      membership("org-d", "org_admin"),
    ]);

    expect(choice.options).toBeNull();
    expect(choice.membershipIds).toEqual(["org-a", "org-b", "org-d"]);
    expect(choice.needsSelector).toBe(true);
    expect(choice.defaultId).toBeNull();
  });

  it("does not ask for a selector with one or no direct membership", () => {
    const single = scoringOrganizationChoice([], [membership("org-a", "scorer")]);
    expect(single.needsSelector).toBe(false);
    expect(single.defaultId).toBe("org-a");
    expect(scoringOrganizationChoice([], []).defaultId).toBeNull();
  });
});
