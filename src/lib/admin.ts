import { createTranslator, type Translate } from "./i18n";
import type {
  GameStatus,
  LeagueCompetition,
  LeagueGame,
  LeagueRosterEntry,
  LeagueSeason,
  LeagueTeamSeason,
} from "./types";

const es = createTranslator("es");

/** `localStorage` key for the operator session. */
export const ADMIN_TOKEN_KEY = "olb.admin.token";

export type AdminRole =
  | "org_admin"
  | "competition_admin"
  | "team_admin"
  | "scorer"
  | "verifier"
  | "viewer";

export type AdminScopeType = "organization" | "competition" | "team_season";

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  status: "active" | "disabled";
  createdAt: string;
}

export interface AdminMembership {
  id: string;
  userId: string;
  scopeType: AdminScopeType;
  scopeId: string;
  role: AdminRole;
  createdAt: string;
}

export interface AdminSession {
  token: string;
  user: AdminUser;
  memberships: AdminMembership[];
}

export interface AdminIdentity {
  user: AdminUser;
  memberships: AdminMembership[];
}

export interface AdminOrganization {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
}

export interface AdminTeam {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
  abbreviation: string | null;
  createdAt: string;
}

export interface AdminPlayer {
  id: string;
  organizationId: string;
  firstName: string;
  lastName: string;
  namePublic: boolean;
  createdAt: string;
}

export interface PlayerConsent {
  id: string;
  playerId: string;
  scope: "public_name";
  guardianName: string;
  relationship: string | null;
  grantedAt: string;
  revokedAt: string | null;
  recordedBy: string | null;
}

export interface PlayerConsentView {
  playerId: string;
  namePublic: boolean;
  consent: PlayerConsent | null;
}

export interface PlayerConsentPayload {
  guardianName: string;
  relationship: string | null;
}

export interface SeasonFormValues {
  name: string;
  year: string;
  status: "active" | "archived";
}

export interface SeasonPayload {
  organizationId: string;
  name: string;
  year: number;
  status: "active" | "archived";
}

export interface CompetitionFormValues {
  seasonId: string;
  name: string;
  kind: "league" | "division";
}

export interface CompetitionPayload {
  seasonId: string;
  name: string;
  kind: "league" | "division";
}

export interface TeamFormValues {
  name: string;
  slug: string;
  abbreviation: string;
}

export interface TeamPayload {
  organizationId: string;
  name: string;
  slug: string;
  abbreviation: string | null;
}

export interface TeamSeasonFormValues {
  teamId: string;
  seasonId: string;
  competitionId: string;
  name: string;
  abbreviation: string;
}

export interface TeamSeasonPayload {
  teamId: string;
  seasonId: string;
  competitionId: string;
  name: string | null;
  abbreviation: string | null;
}

export interface PlayerFormValues {
  firstName: string;
  lastName: string;
}

export interface PlayerPayload {
  organizationId: string;
  firstName: string;
  lastName: string;
}

export interface RosterFormValues {
  teamSeasonId: string;
  playerId: string;
  jersey: string;
  primaryPosition: string;
}

export interface RosterPayload {
  teamSeasonId: string;
  playerId: string;
  jersey: string | null;
  primaryPosition: string | null;
}

export interface GameFormValues {
  seasonId: string;
  competitionId: string;
  homeTeamSeasonId: string;
  awayTeamSeasonId: string;
  scheduledStart: string;
  venue: string;
}

export interface GamePayload {
  seasonId: string;
  competitionId: string;
  homeTeamSeasonId: string;
  awayTeamSeasonId: string;
  scheduledStart: string | null;
  venue: string | null;
}

export interface GameRescheduleValues {
  scheduledStart: string;
  venue: string;
}

export interface GameReschedulePayload {
  scheduledStart: string | null;
  venue: string | null;
}

export interface SeasonUpdateValues {
  name: string;
  year: string;
  status: "active" | "archived";
  startsOn: string;
  endsOn: string;
}

export interface SeasonUpdatePayload {
  name: string;
  year: number;
  status: "active" | "archived";
  startsOn: string | null;
  endsOn: string | null;
}

export interface CompetitionUpdateValues {
  name: string;
  kind: "league" | "division";
  parentId: string;
  sortOrder: string;
}

export interface CompetitionUpdatePayload {
  name: string;
  kind: "league" | "division";
  parentId: string | null;
  sortOrder: number;
}

export interface TeamUpdateValues {
  name: string;
  slug: string;
  abbreviation: string;
}

export interface TeamUpdatePayload {
  name: string;
  slug: string;
  abbreviation: string | null;
}

export interface TeamSeasonUpdateValues {
  name: string;
  abbreviation: string;
  competitionId: string;
}

export interface TeamSeasonUpdatePayload {
  name: string;
  abbreviation: string | null;
  competitionId: string | null;
}

export interface PlayerUpdateValues {
  firstName: string;
  lastName: string;
}

export interface PlayerUpdatePayload {
  firstName: string;
  lastName: string;
}

export interface RosterUpdateValues {
  jersey: string;
  primaryPosition: string;
  eligibilityStart: string;
  eligibilityEnd: string;
  status: "active" | "inactive";
}

export interface RosterUpdatePayload {
  jersey: string | null;
  primaryPosition: string | null;
  eligibilityStart: string | null;
  eligibilityEnd: string | null;
  status: "active" | "inactive";
}

function optional(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

/** `datetime-local` has no zone; the browser interprets it as local time. */
export function toIsoTimestamp(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length === 0) return null;
  const date = new Date(trimmed);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function seasonPayload(values: SeasonFormValues, organizationId: string): SeasonPayload {
  return {
    organizationId,
    name: values.name.trim(),
    year: Number(values.year),
    status: values.status,
  };
}

export function competitionPayload(values: CompetitionFormValues): CompetitionPayload {
  return {
    seasonId: values.seasonId,
    name: values.name.trim(),
    kind: values.kind,
  };
}

export function teamPayload(values: TeamFormValues, organizationId: string): TeamPayload {
  return {
    organizationId,
    name: values.name.trim(),
    slug: values.slug.trim(),
    abbreviation: optional(values.abbreviation),
  };
}

export function teamSeasonPayload(values: TeamSeasonFormValues): TeamSeasonPayload {
  return {
    teamId: values.teamId,
    seasonId: values.seasonId,
    competitionId: values.competitionId,
    name: optional(values.name),
    abbreviation: optional(values.abbreviation),
  };
}

export function playerPayload(values: PlayerFormValues, organizationId: string): PlayerPayload {
  return {
    organizationId,
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
  };
}

export function rosterEntryPayload(values: RosterFormValues): RosterPayload {
  return {
    teamSeasonId: values.teamSeasonId,
    playerId: values.playerId,
    jersey: optional(values.jersey),
    primaryPosition: optional(values.primaryPosition),
  };
}

export function gamePayload(values: GameFormValues): GamePayload {
  return {
    seasonId: values.seasonId,
    competitionId: values.competitionId,
    homeTeamSeasonId: values.homeTeamSeasonId,
    awayTeamSeasonId: values.awayTeamSeasonId,
    scheduledStart: toIsoTimestamp(values.scheduledStart),
    venue: optional(values.venue),
  };
}

/** PATCH body for the reschedule action; only the two mutable display fields. */
export function gameReschedulePayload(values: GameRescheduleValues): GameReschedulePayload {
  return {
    scheduledStart: toIsoTimestamp(values.scheduledStart),
    venue: optional(values.venue),
  };
}

/** API date (`YYYY-MM-DD`) from a date input or an ISO timestamp. */
export function toIsoDate(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length === 0) return null;
  const datePart = /^(\d{4}-\d{2}-\d{2})(?:[T\s].*)?$/.exec(trimmed);
  if (datePart) {
    const date = new Date(`${datePart[1]}T00:00:00Z`);
    return Number.isNaN(date.getTime()) ? null : datePart[1]!;
  }
  const date = new Date(trimmed);
  return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
}

export function seasonUpdatePayload(values: SeasonUpdateValues): SeasonUpdatePayload {
  return {
    name: values.name.trim(),
    year: Number(values.year),
    status: values.status,
    startsOn: toIsoDate(values.startsOn),
    endsOn: toIsoDate(values.endsOn),
  };
}

export function competitionUpdatePayload(
  values: CompetitionUpdateValues,
): CompetitionUpdatePayload {
  return {
    name: values.name.trim(),
    kind: values.kind,
    parentId: optional(values.parentId),
    sortOrder: Number(values.sortOrder),
  };
}

export function teamUpdatePayload(values: TeamUpdateValues): TeamUpdatePayload {
  return {
    name: values.name.trim(),
    slug: values.slug.trim(),
    abbreviation: optional(values.abbreviation),
  };
}

export function teamSeasonUpdatePayload(
  values: TeamSeasonUpdateValues,
): TeamSeasonUpdatePayload {
  return {
    name: values.name.trim(),
    abbreviation: optional(values.abbreviation),
    competitionId: optional(values.competitionId),
  };
}

export function playerUpdatePayload(values: PlayerUpdateValues): PlayerUpdatePayload {
  return {
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
  };
}

export function rosterUpdatePayload(values: RosterUpdateValues): RosterUpdatePayload {
  return {
    jersey: optional(values.jersey),
    primaryPosition: optional(values.primaryPosition),
    eligibilityStart: toIsoDate(values.eligibilityStart),
    eligibilityEnd: toIsoDate(values.eligibilityEnd),
    status: values.status,
  };
}

/** `<input type="datetime-local">` value in the operator's local timezone. */
export function toDateTimeLocalValue(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

/** Copy for a cancelled game that the API refuses to delete. */
export function gameDeleteErrorMessage(detail: string | null, t: Translate = es): string {
  if (detail === "game has events and cannot be deleted") {
    return t("admin.delete.game.events");
  }
  if (detail === "only a scheduled game can be deleted") {
    return t("admin.delete.game.notScheduled");
  }
  return t("admin.delete.game.activity");
}

/** Copy for catalog deletes that the API refuses with `409`. */
export function catalogDeleteErrorMessage(detail: string | null, t: Translate = es): string {
  switch (detail) {
    case "season still has competitions, team seasons or games":
      return t("admin.delete.catalog.season");
    case "competition still has team seasons or games":
      return t("admin.delete.catalog.competition");
    case "team still has team seasons":
      return t("admin.delete.catalog.team");
    case "team season still has games":
      return t("admin.delete.catalog.teamSeason");
    case "player still has roster entries; use force=true":
      return t("admin.delete.catalog.player");
    default:
      return t("admin.delete.catalog.generic");
  }
}

/** The player delete needs a second confirmation with `force=true`. */
export function playerDeleteNeedsForce(detail: string | null): boolean {
  return detail === "player still has roster entries; use force=true";
}

/**
 * Re-selecting the season that is already loaded is a no-op; clearing the
 * dependent lists would unmount the competition, team-season and game forms.
 */
export function shouldReloadSeason(currentId: string | null, nextId: string): boolean {
  return currentId !== nextId;
}

/**
 * Keeps the current season when it still exists; otherwise prefers the active
 * season and falls back to the first row.
 */
export function preferredSeasonId(
  seasons: readonly { id: string; status: string }[],
  currentId?: string | null,
): string | null {
  if (currentId && seasons.some((season) => season.id === currentId)) return currentId;
  return seasons.find((season) => season.status === "active")?.id ?? seasons[0]?.id ?? null;
}

/** Keeps the current competition when it still exists; otherwise uses the first row. */
export function preferredCompetitionId(
  competitions: readonly { id: string }[],
  currentId?: string | null,
): string | null {
  if (currentId && competitions.some((competition) => competition.id === currentId)) {
    return currentId;
  }
  return competitions[0]?.id ?? null;
}

/** Memberships that grant catalog-wide admin inside one organization. */
export function orgAdminMemberships(memberships: AdminMembership[]): AdminMembership[] {
  return memberships.filter(
    (membership) =>
      membership.scopeType === "organization" && membership.role === "org_admin",
  );
}

/** Copy for read failures and admin writes. The API speaks English. */
export function adminErrorMessage(status: number, t: Translate = es): string {
  switch (status) {
    case 0:
      return t("admin.error.connect");
    case 400:
      return t("admin.error.badRequest");
    case 401:
      return t("admin.error.unauthorized");
    case 403:
      return t("admin.error.forbidden");
    case 404:
      return t("admin.error.notFound");
    case 409:
      return t("admin.error.conflict");
    case 413:
      return t("admin.error.payloadTooLarge");
    case 429:
      return t("admin.error.tooMany");
    case 500:
      return t("admin.error.server");
    case 503:
      return t("admin.error.unavailable");
    default:
      return t("admin.error.unknownStatus", { status });
  }
}

/**
 * `409` from the admin API carries the reason in `detail`; keep the copy
 * specific instead of telling every operator that a record already exists.
 */
export function adminConflictMessage(detail: string | null, t: Translate = es): string {
  const value = (detail ?? "").toLowerCase();
  if (value.includes("email already exists")) {
    return t("admin.error.conflictEmail");
  }
  if (value.includes("cannot disable their own account")) {
    return t("admin.error.conflictSelfDisable");
  }
  if (value.includes("active public-name consent")) {
    return t("admin.error.conflictConsent");
  }
  if (value.includes("still has") || value.includes("has events and cannot be deleted")) {
    return t("admin.error.conflictInUse");
  }
  if (value.includes("only a scheduled")) {
    return t("admin.error.conflictState");
  }
  return t("admin.error.conflict");
}

export function loginErrorMessage(status: number, t: Translate = es): string {
  if (status === 401) return t("admin.error.loginInvalid");
  return adminErrorMessage(status, t);
}

const GAME_STATUS_KEYS: Record<GameStatus, string> = {
  scheduled: "admin.game.status.scheduled",
  live: "admin.game.status.live",
  final: "admin.game.status.final",
  suspended: "admin.game.status.suspended",
  forfeit: "admin.game.status.forfeit",
};

export function gameStatusLabel(status: GameStatus, t: Translate = es): string {
  return t(GAME_STATUS_KEYS[status]);
}

/** Convenience view over the records the console keeps after each create. */
export interface AdminCatalog {
  seasons: LeagueSeason[];
  competitions: LeagueCompetition[];
  teamSeasons: LeagueTeamSeason[];
  games: LeagueGame[];
  teams: AdminTeam[];
  players: AdminPlayer[];
  rosterEntries: LeagueRosterEntry[];
}
