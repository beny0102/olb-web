import { AdminApiError, adminApiBase } from "./admin-api";
import {
  adminErrorMessage,
  type AdminMembership,
  type AdminRole,
  type AdminScopeType,
  type AdminUser,
} from "./admin";
import { createTranslator, type Translate } from "./i18n";
import { PASSWORD_MIN_LENGTH } from "./password-policy";
import type { LeagueTeamSeason } from "./types";

const es = createTranslator("es");

/**
 * Browser-only client for the `/admin/users` and `/admin/memberships` routes.
 * Every call needs the operator token stored under `ADMIN_TOKEN_KEY`.
 */
const BASE = adminApiBase().replace(/\/$/, "");
const TIMEOUT_MS = 8000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+$/;

export const USER_PASSWORD_MIN_LENGTH = PASSWORD_MIN_LENGTH;

export type UserAdminAction =
  | "read"
  | "create-user"
  | "update-user"
  | "set-password"
  | "create-membership"
  | "delete-membership";

export interface MembershipDraft {
  scopeType: AdminScopeType;
  scopeId: string;
  role: AdminRole;
}

export interface CreateUserPayload {
  name: string;
  email: string;
  password: string;
  memberships?: MembershipDraft[];
}

export interface CreateUserResponse {
  user: AdminUser;
  memberships: AdminMembership[];
}

export interface MembershipPayload extends MembershipDraft {
  userId: string;
}

export interface SetPasswordResponse {
  updated: true;
  sessionsRevoked: number;
}

export interface UserFormValues {
  name: string;
  email: string;
  password: string;
}

export interface UserFormErrors {
  name?: string;
  email?: string;
  password?: string;
}

export interface MembershipFormValues extends MembershipDraft {
  userId: string;
}

export interface MembershipFormErrors {
  userId?: string;
  scopeType?: string;
  scopeId?: string;
  role?: string;
}

export interface ScopeNames {
  organizations: Readonly<Record<string, string>>;
  competitions: Readonly<Record<string, string>>;
  teamSeasons: Readonly<Record<string, string>>;
}

export interface ScopeTypeOption {
  value: AdminScopeType;
  label: string;
}

export interface RoleOption {
  value: AdminRole;
  label: string;
}

export const SCOPE_TYPE_OPTIONS: readonly ScopeTypeOption[] = [
  { value: "organization", label: "Organización" },
  { value: "competition", label: "Competencia" },
  { value: "team_season", label: "Equipo en temporada" },
];

export const ROLE_OPTIONS: readonly RoleOption[] = [
  { value: "org_admin", label: "Admin. de organización" },
  { value: "competition_admin", label: "Admin. de competencia" },
  { value: "team_admin", label: "Admin. de equipo" },
  { value: "scorer", label: "Anotador" },
  { value: "verifier", label: "Verificador" },
  { value: "viewer", label: "Lector" },
];

const ROLE_KEYS: Record<AdminRole, string> = {
  org_admin: "admin.role.orgAdmin",
  competition_admin: "admin.role.competitionAdmin",
  team_admin: "admin.role.teamAdmin",
  scorer: "admin.role.scorer",
  verifier: "admin.role.verifier",
  viewer: "admin.role.viewer",
};

const SCOPE_TYPE_KEYS: Record<AdminScopeType, string> = {
  organization: "admin.scope.organization",
  competition: "admin.scope.competition",
  team_season: "admin.scope.teamSeason",
};

export function roleLabel(role: AdminRole, t: Translate = es): string {
  return t(ROLE_KEYS[role]);
}

export function scopeTypeLabel(scopeType: AdminScopeType, t: Translate = es): string {
  return t(SCOPE_TYPE_KEYS[scopeType]);
}

export function userStatusLabel(
  status: AdminUser["status"],
  t: Translate = es,
): string {
  return status === "active" ? t("admin.userStatus.active") : t("admin.userStatus.disabled");
}

/** Readable label for a team season: `Tiburones · Zona Norte`. */
export function teamSeasonScopeLabel(
  teamSeason: Pick<LeagueTeamSeason, "teamName" | "competitionName" | "name">,
): string {
  const team = teamSeason.teamName || teamSeason.name;
  return [team, teamSeason.competitionName].filter(Boolean).join(" · ") || teamSeason.name;
}

export function membershipScopeLabel(
  membership: Pick<AdminMembership, "scopeType" | "scopeId">,
  names: ScopeNames,
): string {
  switch (membership.scopeType) {
    case "organization":
      return names.organizations[membership.scopeId] ?? membership.scopeId;
    case "competition":
      return names.competitions[membership.scopeId] ?? membership.scopeId;
    case "team_season":
      return names.teamSeasons[membership.scopeId] ?? membership.scopeId;
  }
}

/** Adds new users to the list without dropping accounts created without memberships. */
export function mergeUsers(current: readonly AdminUser[], incoming: readonly AdminUser[]): AdminUser[] {
  const byId = new Map<string, AdminUser>();
  for (const user of incoming) byId.set(user.id, user);
  for (const user of current) {
    if (!byId.has(user.id)) byId.set(user.id, user);
  }
  return [...byId.values()].sort(
    (a, b) => a.email.localeCompare(b.email) || a.id.localeCompare(b.id),
  );
}

export function mergeMemberships(
  current: readonly AdminMembership[],
  incoming: readonly AdminMembership[],
): AdminMembership[] {
  const byId = new Map<string, AdminMembership>();
  for (const membership of current) byId.set(membership.id, membership);
  for (const membership of incoming) byId.set(membership.id, membership);
  return [...byId.values()];
}

export function validatePassword(
  password: string,
  t: Translate = es,
): string | null {
  return password.length < USER_PASSWORD_MIN_LENGTH
    ? t("admin.users.validation.passwordMin", { min: USER_PASSWORD_MIN_LENGTH })
    : null;
}

export function validateUserForm(
  values: UserFormValues,
  t: Translate = es,
): UserFormErrors {
  const errors: UserFormErrors = {};
  if (values.name.trim().length === 0) {
    errors.name = t("admin.users.validation.name");
  }

  const email = values.email.trim();
  if (email.length === 0) {
    errors.email = t("admin.users.validation.emailRequired");
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = t("admin.users.validation.emailInvalid");
  }

  const passwordError = validatePassword(values.password, t);
  if (passwordError) errors.password = passwordError;
  return errors;
}

export function validateMembershipForm(
  values: Pick<MembershipDraft, "scopeType" | "scopeId" | "role"> & { userId?: string },
  t: Translate = es,
): MembershipFormErrors {
  const errors: MembershipFormErrors = {};
  if (values.userId !== undefined && values.userId.trim().length === 0) {
    errors.userId = t("admin.users.validation.user");
  }
  if (!SCOPE_TYPE_OPTIONS.some((option) => option.value === values.scopeType)) {
    errors.scopeType = t("admin.users.validation.scopeType");
  }
  if (values.scopeId.trim().length === 0) {
    errors.scopeId = t("admin.users.validation.scope");
  }
  if (!ROLE_OPTIONS.some((option) => option.value === values.role)) {
    errors.role = t("admin.users.validation.role");
  }
  return errors;
}

export function createUserPayload(
  values: UserFormValues,
  memberships: readonly MembershipDraft[] = [],
): CreateUserPayload {
  const payload: CreateUserPayload = {
    name: values.name.trim(),
    email: values.email.trim(),
    password: values.password,
  };
  if (memberships.length > 0) {
    payload.memberships = memberships.map((membership) => ({
      scopeType: membership.scopeType,
      scopeId: membership.scopeId,
      role: membership.role,
    }));
  }
  return payload;
}

export function membershipPayload(values: MembershipFormValues): MembershipPayload {
  return {
    userId: values.userId,
    scopeType: values.scopeType,
    scopeId: values.scopeId,
    role: values.role,
  };
}

/** Copy for user administration failures. The API speaks English. */
export function adminUsersErrorMessage(
  status: number,
  action: UserAdminAction = "read",
  t: Translate = es,
): string {
  switch (status) {
    case 0:
      return t("admin.users.error.connect");
    case 400:
      return t("admin.users.error.badRequest");
    case 401:
      return t("admin.users.error.unauthorized");
    case 403:
      return t("admin.users.error.forbidden");
    case 404:
      return t("admin.users.error.notFound");
    case 409:
      switch (action) {
        case "create-user":
          return t("admin.users.error.createUser");
        case "update-user":
          return t("admin.users.error.updateUser");
        case "create-membership":
          return t("admin.users.error.createMembership");
        case "delete-membership":
          return t("admin.users.error.deleteMembership");
        default:
          return t("admin.users.error.conflict");
      }
    default:
      return adminErrorMessage(status, t);
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  action?: UserAdminAction;
}

function readJson(text: string): unknown {
  if (text.length === 0) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

function apiMessage(payload: unknown): string | null {
  if (typeof payload !== "object" || payload === null) return null;
  const message = (payload as { message?: unknown }).message;
  if (typeof message === "string") return message;
  if (Array.isArray(message) && typeof message[0] === "string") return message[0];
  return null;
}

async function request<T>(
  path: string,
  token: string,
  options: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
  };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";

  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    const timedOut =
      typeof DOMException !== "undefined" &&
      error instanceof DOMException &&
      error.name === "TimeoutError";
    throw new AdminApiError(
      0,
      timedOut
        ? "La API tardó demasiado en responder. Inténtalo de nuevo."
        : adminUsersErrorMessage(0, options.action),
    );
  }

  const payload = readJson(await response.text());
  if (!response.ok) {
    throw new AdminApiError(
      response.status,
      adminUsersErrorMessage(response.status, options.action),
      apiMessage(payload),
    );
  }
  return payload as T;
}

export function listUsers(token: string): Promise<AdminUser[]> {
  return request<AdminUser[]>("/admin/users", token);
}

export function createUser(
  token: string,
  payload: CreateUserPayload,
): Promise<CreateUserResponse> {
  return request<CreateUserResponse>("/admin/users", token, {
    method: "POST",
    body: payload,
    action: "create-user",
  });
}

export function updateUserStatus(
  token: string,
  userId: string,
  status: AdminUser["status"],
): Promise<AdminUser> {
  return request<AdminUser>(`/admin/users/${encodeURIComponent(userId)}`, token, {
    method: "PATCH",
    body: { status },
    action: "update-user",
  });
}

export function resetUserPassword(
  token: string,
  userId: string,
  password: string,
): Promise<SetPasswordResponse> {
  return request<SetPasswordResponse>(
    `/admin/users/${encodeURIComponent(userId)}/password`,
    token,
    {
      method: "POST",
      body: { password },
      action: "set-password",
    },
  );
}

export function listMemberships(token: string): Promise<AdminMembership[]> {
  return request<AdminMembership[]>("/admin/memberships", token);
}

export function createMembership(
  token: string,
  payload: MembershipPayload,
): Promise<AdminMembership> {
  return request<AdminMembership>("/admin/memberships", token, {
    method: "POST",
    body: payload,
    action: "create-membership",
  });
}

export function deleteMembership(
  token: string,
  membershipId: string,
): Promise<{ deleted: true }> {
  return request<{ deleted: true }>(
    `/admin/memberships/${encodeURIComponent(membershipId)}`,
    token,
    { method: "DELETE", action: "delete-membership" },
  );
}
