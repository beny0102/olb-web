/**
 * Pure helpers for the league transfer panel, the roster CSV paste and the
 * onboarding checklist. No browser or network access: everything here is
 * testable in node.
 */

import { createTranslator, type Locale, type Translate } from "./i18n";

const es = createTranslator("es");

export const LEAGUE_BUNDLE_FORMAT = "olb.league/1";
export const ONBOARDING_DISMISSED_KEY = "olb.admin.onboarding.dismissed";

export interface LeagueBundlePlayer {
  id: string;
  firstName: string;
  lastName: string;
}

export interface LeagueBundleRosterEntry {
  id: string;
  player: LeagueBundlePlayer;
  jersey: string | null;
  primaryPosition: string | null;
  eligibilityStart: string | null;
  eligibilityEnd: string | null;
  status: "active" | "inactive";
}

export interface LeagueBundleCompetition {
  id: string;
  name: string;
  kind: "league" | "division";
  parentId: string | null;
  level: number;
  sortOrder: number;
}

export interface LeagueBundleSeason {
  id: string;
  year: number;
  name: string;
  status: "active" | "archived";
  startsOn: string | null;
  endsOn: string | null;
  competitions: LeagueBundleCompetition[];
}

export interface LeagueBundleTeam {
  id: string;
  name: string;
  slug: string;
  abbreviation: string | null;
}

export interface LeagueBundleTeamSeason {
  id: string;
  teamId: string;
  seasonId: string;
  competitionId: string | null;
  name: string | null;
  abbreviation: string | null;
  roster: LeagueBundleRosterEntry[];
}

export interface LeagueBundleGame {
  id: string;
  seasonId: string;
  competitionId: string;
  homeTeamSeasonId: string;
  awayTeamSeasonId: string;
  scheduledStart: string | null;
  venue: string | null;
  coverage: string;
  dataSource: string;
  rulesProfile: unknown | null;
}

/** Consent rows only travel in an identified export; import ignores them. */
export interface LeagueBundleConsent {
  playerId: string;
  scope: string;
  status: string;
  guardianName: string | null;
  relationship: string | null;
  grantedAt: string;
  revokedAt: string | null;
  recordedBy: string | null;
}

export interface LeagueBundleOrganization {
  slug: string;
  name: string;
}

export interface LeagueBundle {
  format: string;
  exportedAt: string;
  organization: LeagueBundleOrganization;
  seasons: LeagueBundleSeason[];
  teams: LeagueBundleTeam[];
  teamSeasons: LeagueBundleTeamSeason[];
  games: LeagueBundleGame[];
  identified: boolean;
  consents: LeagueBundleConsent[];
}

export interface LeagueBundleSummary {
  seasons: number;
  competitions: number;
  teams: number;
  teamSeasons: number;
  players: number;
  rosterEntries: number;
  games: number;
}

export interface LeagueBundleMetadata {
  format: string;
  organizationSlug: string;
  organizationName: string;
  exportedAt: string;
  identified: boolean;
  consents: number;
  summary: LeagueBundleSummary;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function arrayOf(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function stringOf(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function playerKey(entry: Record<string, unknown>): string {
  const player = entry.player;
  if (isRecord(player)) {
    const id = stringOf(player.id);
    if (id.length > 0) return `id:${id}`;
    return `name:${stringOf(player.firstName).toLowerCase()}\u0000${stringOf(player.lastName).toLowerCase()}`;
  }
  return "";
}

/** Counts every entity in a bundle. Tolerates malformed input. */
export function summarizeBundle(bundle: unknown): LeagueBundleSummary {
  const root = isRecord(bundle) ? bundle : {};
  const seasons = arrayOf(root.seasons);
  const teamSeasons = arrayOf(root.teamSeasons);
  const players = new Set<string>();
  let competitions = 0;
  let rosterEntries = 0;

  for (const season of seasons) {
    if (isRecord(season)) competitions += arrayOf(season.competitions).length;
  }

  for (const teamSeason of teamSeasons) {
    if (!isRecord(teamSeason)) continue;
    for (const entry of arrayOf(teamSeason.roster)) {
      if (!isRecord(entry)) continue;
      rosterEntries += 1;
      const key = playerKey(entry);
      if (key.length > 0) players.add(key);
    }
  }

  return {
    seasons: seasons.length,
    competitions,
    teams: arrayOf(root.teams).length,
    teamSeasons: teamSeasons.length,
    players: players.size,
    rosterEntries,
    games: arrayOf(root.games).length,
  };
}

export function leagueBundleMetadata(bundle: unknown): LeagueBundleMetadata {
  const root = isRecord(bundle) ? bundle : {};
  const organization = isRecord(root.organization) ? root.organization : {};
  return {
    format: stringOf(root.format),
    organizationSlug: stringOf(organization.slug),
    organizationName: stringOf(organization.name),
    exportedAt: stringOf(root.exportedAt),
    identified: root.identified === true,
    consents: arrayOf(root.consents).length,
    summary: summarizeBundle(bundle),
  };
}

export interface LeagueBundleParseResult {
  bundle: LeagueBundle | null;
  error: string | null;
}

/** Validates enough of the bundle to show its metadata before sending it. */
export function parseLeagueBundleText(
  text: string,
  t: Translate = es,
): LeagueBundleParseResult {
  if (text.trim().length === 0) {
    return { bundle: null, error: t("admin.transfer.error.bundleEmpty") };
  }

  let payload: unknown;
  try {
    payload = JSON.parse(text) as unknown;
  } catch {
    return { bundle: null, error: t("admin.transfer.error.bundleJson") };
  }

  if (!isRecord(payload)) {
    return { bundle: null, error: t("admin.transfer.error.bundleNotLeague") };
  }

  const format = stringOf(payload.format);
  if (format !== LEAGUE_BUNDLE_FORMAT) {
    return {
      bundle: null,
      error: t("admin.transfer.error.bundleFormat", { format: LEAGUE_BUNDLE_FORMAT }),
    };
  }

  const organization = isRecord(payload.organization) ? payload.organization : {};
  const slug = stringOf(organization.slug);
  if (slug.length === 0) {
    return {
      bundle: null,
      error: t("admin.transfer.error.bundleOrganization"),
    };
  }

  const bundle: LeagueBundle = {
    ...(payload as unknown as LeagueBundle),
    identified: payload.identified === true,
    consents: Array.isArray(payload.consents) ? (payload.consents as LeagueBundleConsent[]) : [],
  };
  return { bundle, error: null };
}

/** Human readable file size in the active locale. */
export function formatFileSize(bytes: number, locale: Locale = "es"): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const decimal = locale === "en" ? "." : ",";
  const number = (value: number, digits: number) =>
    value.toFixed(digits).replace(".", decimal);
  const kilobytes = bytes / 1024;
  if (kilobytes < 1024) {
    return `${number(kilobytes, kilobytes < 10 ? 1 : 0)} kB`;
  }
  const megabytes = kilobytes / 1024;
  return `${number(megabytes, megabytes < 10 ? 1 : 0)} MB`;
}

/**
 * File name from `Content-Disposition`, falling back to
 * `<organization-slug>-league.json`. Strips any directory component.
 */
export function exportFileName(
  contentDisposition: string | null | undefined,
  organizationSlug: string | null | undefined,
): string {
  const fallbackSlug = (organizationSlug ?? "").trim() || "league";
  const fallback = `${fallbackSlug}-league.json`;
  if (!contentDisposition) return fallback;

  const encoded = /filename\*\s*=\s*UTF-8''([^;]+)/i.exec(contentDisposition);
  let candidate: string | null = null;
  if (encoded?.[1]) {
    try {
      candidate = decodeURIComponent(encoded[1].trim());
    } catch {
      candidate = encoded[1].trim();
    }
  } else {
    const plain = /filename\s*=\s*(?:"([^"]*)"|([^;]+))/i.exec(contentDisposition);
    candidate = (plain?.[1] ?? plain?.[2] ?? "").trim();
  }

  candidate = (candidate ?? "").replace(/\\/g, "/").split("/").pop() ?? "";
  candidate = candidate.replace(/^\.+/, "").trim();
  return candidate.length > 0 ? candidate : fallback;
}

export interface LeagueImportCounts {
  seasons: number;
  competitions: number;
  teams: number;
  teamSeasons: number;
  players: number;
  rosterEntries: number;
  games: number;
}

export interface LeagueImportConflict {
  entity: string;
  id: string;
  key: string;
  message: string;
}

export interface LeagueImportResult {
  dryRun: boolean;
  created: LeagueImportCounts;
  updated: LeagueImportCounts;
  unchanged: LeagueImportCounts;
  conflicts: LeagueImportConflict[];
  warnings: string[];
}

export const IMPORT_COUNT_KEYS = [
  "seasons",
  "competitions",
  "teams",
  "teamSeasons",
  "players",
  "rosterEntries",
  "games",
] as const;

export type ImportCountKey = (typeof IMPORT_COUNT_KEYS)[number];

export const IMPORT_COUNT_LABELS: Record<ImportCountKey, string> = {
  seasons: "Temporadas",
  competitions: "Competencias",
  teams: "Equipos",
  teamSeasons: "Inscripciones",
  players: "Jugadores",
  rosterEntries: "Entradas de roster",
  games: "Juegos",
};

export interface ImportDiffRow {
  key: ImportCountKey;
  label: string;
  created: number;
  updated: number;
  unchanged: number;
}

export function importDiffRows(
  result: LeagueImportResult,
  t: Translate = es,
): ImportDiffRow[] {
  return IMPORT_COUNT_KEYS.map((key) => ({
    key,
    label: t(`admin.transfer.count.${key}`),
    created: result.created[key],
    updated: result.updated[key],
    unchanged: result.unchanged[key],
  }));
}

export interface BundleSummaryRow {
  key: ImportCountKey;
  label: string;
  value: number;
}

export function bundleSummaryRows(
  summary: LeagueBundleSummary,
  t: Translate = es,
): BundleSummaryRow[] {
  return IMPORT_COUNT_KEYS.map((key) => ({
    key,
    label: t(`admin.transfer.count.${key}`),
    value: summary[key],
  }));
}

export function importPayloadCode(payload: unknown): string | null {
  if (!isRecord(payload)) return null;
  return typeof payload.code === "string" ? payload.code : null;
}

export function importConflicts(payload: unknown): LeagueImportConflict[] {
  if (!isRecord(payload) || !Array.isArray(payload.conflicts)) return [];
  const conflicts: LeagueImportConflict[] = [];
  for (const raw of payload.conflicts) {
    if (!isRecord(raw)) continue;
    conflicts.push({
      entity: stringOf(raw.entity),
      id: stringOf(raw.id),
      key: stringOf(raw.key),
      message: stringOf(raw.message),
    });
  }
  return conflicts;
}

export function exportLeagueErrorMessage(
  status: number,
  t: Translate = es,
): string {
  switch (status) {
    case 0:
      return t("admin.transfer.error.connect");
    case 400:
      return t("admin.transfer.error.exportBadRequest");
    case 401:
      return t("admin.transfer.error.unauthorized");
    case 403:
      return t("admin.transfer.error.exportForbidden");
    case 404:
      return t("admin.transfer.error.exportNotFound");
    default:
      return t("admin.transfer.error.exportUnknown", { status });
  }
}

export interface LeagueImportErrorInput {
  status: number;
  code: string | null;
  detail: string | null;
}

export interface LeagueImportErrorContext {
  organizationSlug: string;
  bundleSlug: string | null;
}

export function importLeagueErrorMessage(
  input: LeagueImportErrorInput,
  context: LeagueImportErrorContext,
  t: Translate = es,
): string {
  if (input.code === "organization_mismatch") {
    const bundleSlug = context.bundleSlug ?? t("admin.transfer.import.orgFallback");
    return t("admin.transfer.error.organizationMismatch", {
      bundle: bundleSlug,
      organization: context.organizationSlug,
    });
  }
  if (input.code === "import_conflicts" || (input.status === 409 && input.detail === "import conflicts")) {
    return t("admin.transfer.error.conflicts");
  }

  switch (input.status) {
    case 0:
      return t("admin.transfer.error.connect");
    case 400:
      return t("admin.transfer.error.importBadRequest");
    case 401:
      return t("admin.transfer.error.unauthorized");
    case 403:
      return t("admin.transfer.error.importForbidden");
    case 404:
      return t("admin.transfer.error.importNotFound");
    case 409:
      return t("admin.transfer.error.importConflict");
    case 413:
      return t("admin.error.payloadTooLarge");
    default:
      return t("admin.transfer.error.importUnknown", { status: input.status });
  }
}

export interface RosterImportRowPayload {
  firstName: string;
  lastName: string;
  jersey?: string;
  primaryPosition?: string;
}

export type RosterImportAction =
  | "create_player"
  | "create_roster_entry"
  | "update_roster_entry"
  | "unchanged";

export interface RosterImportRowResult extends RosterImportRowPayload {
  action: RosterImportAction;
  playerId: string | null;
  rosterEntryId: string | null;
}

export interface RosterImportResult {
  dryRun: boolean;
  created: { players: number; rosterEntries: number };
  updated: { rosterEntries: number };
  unchanged: number;
  rows: RosterImportRowResult[];
}

export function rosterActionLabel(
  action: RosterImportAction,
  t: Translate = es,
): string {
  const keys: Record<RosterImportAction, string> = {
    create_player: "admin.csv.action.createPlayer",
    create_roster_entry: "admin.csv.action.createRosterEntry",
    update_roster_entry: "admin.csv.action.updateRosterEntry",
    unchanged: "admin.csv.action.unchanged",
  };
  return t(keys[action]);
}

export function rosterImportErrorMessage(
  status: number,
  detail: string | null = null,
  t: Translate = es,
): string {
  if (status === 400) {
    if (detail?.toLowerCase().includes("duplicate roster row")) {
      return t("admin.csv.error.duplicateApi");
    }
    return t("admin.csv.error.invalid");
  }
  switch (status) {
    case 0:
      return t("admin.error.connect");
    case 401:
      return t("admin.error.unauthorized");
    case 403:
      return t("admin.csv.error.forbidden");
    case 404:
      return t("admin.csv.error.notFound");
    case 409:
      return t("admin.csv.error.conflict");
    case 413:
      return t("admin.error.payloadTooLarge");
    default:
      return t("admin.csv.error.unknown", { status });
  }
}

// ---------------------------------------------------------------------------
// Roster CSV

export interface RosterCsvRow {
  firstName: string;
  lastName: string;
  jersey: string;
  primaryPosition: string;
}

export interface RosterCsvError {
  line: number;
  message: string;
}

export interface RosterCsvParseResult {
  rows: RosterCsvRow[];
  errors: RosterCsvError[];
}

interface ParsedLine {
  cells: string[];
  quotedError: boolean;
}

function parseCsvLine(line: string): ParsedLine {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  let quotedError = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (quoted) {
      if (char === '"') {
        if (line[index + 1] === '"') {
          current += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        current += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      cells.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  if (quoted) quotedError = true;
  cells.push(current);

  return { cells: cells.map((cell) => cell.trim()), quotedError };
}

/**
 * Parses one player per line: `firstName,lastName,jersey,position`.
 * Quotes are supported, extra empty trailing columns are ignored, jersey and
 * position may be empty, and repeated first+last names are rejected.
 */
export function parseRosterCsv(
  text: string,
  t: Translate = es,
): RosterCsvParseResult {
  const rows: RosterCsvRow[] = [];
  const errors: RosterCsvError[] = [];
  const seen = new Set<string>();
  const lines = text.split(/\r?\n/);

  for (let index = 0; index < lines.length; index += 1) {
    const rawLine = lines[index] ?? "";
    const lineNumber = index + 1;
    if (rawLine.trim().length === 0) continue;

    const { cells, quotedError } = parseCsvLine(rawLine);
    if (quotedError) {
      errors.push({ line: lineNumber, message: t("admin.csv.error.unclosed") });
      continue;
    }

    if (cells.slice(4).some((cell) => cell.length > 0)) {
      errors.push({ line: lineNumber, message: t("admin.csv.error.tooManyColumns") });
      continue;
    }

    const firstName = cells[0] ?? "";
    const lastName = cells[1] ?? "";
    const jersey = cells[2] ?? "";
    const primaryPosition = cells[3] ?? "";

    if (firstName.length === 0 || lastName.length === 0) {
      errors.push({ line: lineNumber, message: t("admin.csv.error.missingName") });
      continue;
    }

    const key = `${firstName.toLowerCase()}\u0000${lastName.toLowerCase()}`;
    if (seen.has(key)) {
      errors.push({
        line: lineNumber,
        message: t("admin.csv.error.duplicate", {
          name: `${firstName} ${lastName}`,
        }),
      });
      continue;
    }
    seen.add(key);

    rows.push({ firstName, lastName, jersey, primaryPosition });
  }

  return { rows, errors };
}

export function rosterCsvPayload(rows: RosterCsvRow[]): RosterImportRowPayload[] {
  return rows.map((row) => {
    const payload: RosterImportRowPayload = {
      firstName: row.firstName,
      lastName: row.lastName,
    };
    if (row.jersey.length > 0) payload.jersey = row.jersey;
    if (row.primaryPosition.length > 0) payload.primaryPosition = row.primaryPosition;
    return payload;
  });
}

// ---------------------------------------------------------------------------
// Onboarding checklist

export interface OnboardingTeamSeason {
  id: string;
  rosterCount: number;
}

export interface OnboardingData {
  seasons: number;
  competitions: number;
  teamSeasons: OnboardingTeamSeason[];
  games: number;
  additionalUsers: number;
}

export interface OnboardingItem {
  id: "season" | "competition" | "teamSeasons" | "rosters" | "games" | "users";
  label: string;
  detail: string;
  done: boolean;
  required: boolean;
  href: string;
}

export function onboardingChecklist(
  data: OnboardingData,
  t: Translate = es,
): OnboardingItem[] {
  const hasTeamSeasons = data.teamSeasons.length > 0;
  return [
    {
      id: "season",
      label: t("admin.onboarding.season.label"),
      detail: t("admin.onboarding.season.detail"),
      done: data.seasons > 0,
      required: true,
      href: "#form-season",
    },
    {
      id: "competition",
      label: t("admin.onboarding.competition.label"),
      detail: t("admin.onboarding.competition.detail"),
      done: data.competitions > 0,
      required: true,
      href: "#form-competition",
    },
    {
      id: "teamSeasons",
      label: t("admin.onboarding.teamSeasons.label"),
      detail: t("admin.onboarding.teamSeasons.detail"),
      done: data.teamSeasons.length >= 2,
      required: true,
      href: "#form-team-season",
    },
    {
      id: "rosters",
      label: t("admin.onboarding.rosters.label"),
      detail: t("admin.onboarding.rosters.detail"),
      done: hasTeamSeasons && data.teamSeasons.every((teamSeason) => teamSeason.rosterCount > 0),
      required: true,
      href: "#list-roster",
    },
    {
      id: "games",
      label: t("admin.onboarding.games.label"),
      detail: t("admin.onboarding.games.detail"),
      done: data.games > 0,
      required: true,
      href: "#list-games",
    },
    {
      id: "users",
      label: t("admin.onboarding.users.label"),
      detail: t("admin.onboarding.users.detail"),
      done: data.additionalUsers > 0,
      required: false,
      href: "/admin/users",
    },
  ];
}

export function onboardingReady(items: OnboardingItem[]): boolean {
  return items.filter((item) => item.required).every((item) => item.done);
}
