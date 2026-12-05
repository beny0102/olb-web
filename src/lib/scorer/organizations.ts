import type { Membership, ScoringOrganization } from "./auth";

const SCORING_ROLES = ["org_admin", "competition_admin", "team_admin", "scorer"];

export interface OrganizationOption {
  id: string;
  name: string;
}

export interface ScoringOrganizationChoice {
  /** Present when `/auth/me` returned the additive field. */
  options: OrganizationOption[] | null;
  /** Legacy fallback: organization ids from direct scoring memberships. */
  membershipIds: string[];
  /** The API needs an explicit organizationId when the scorer can pick one. */
  needsSelector: boolean;
  /** The only scoring organisation, sent explicitly when no selector shows. */
  defaultId: string | null;
}

/**
 * `/auth/me` may return the additive `scoringOrganizations`. When it does, it
 * is authoritative; older deployments omit it and the direct organization
 * memberships with a scoring role keep the selector working.
 */
export function scoringOrganizationChoice(
  scoringOrganizations: readonly ScoringOrganization[] | undefined,
  memberships: readonly Membership[],
): ScoringOrganizationChoice {
  if (scoringOrganizations && scoringOrganizations.length > 0) {
    return {
      options: scoringOrganizations.map(({ id, name }) => ({ id, name })),
      membershipIds: [],
      needsSelector: scoringOrganizations.length > 1,
      defaultId: scoringOrganizations[0]?.id ?? null,
    };
  }

  const ids = new Set<string>();
  for (const membership of memberships) {
    if (
      membership.scopeType === "organization" &&
      SCORING_ROLES.includes(membership.role)
    ) {
      ids.add(membership.scopeId);
    }
  }

  return {
    options: null,
    membershipIds: [...ids],
    needsSelector: ids.size > 1,
    defaultId: ids.size === 1 ? [...ids][0]! : null,
  };
}
