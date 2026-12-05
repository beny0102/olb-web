import { createTranslator, type Translate } from "./i18n";

const es = createTranslator("es");

/** Free-text paths the redaction API accepts, in the order the panel lists them. */
export const REDACTION_FIELDS = [
  "note.text",
  "note.tags",
  "ball_in_play.description",
  "ball_in_play.raw",
  "amendment.note",
  "discrepancy.resolution",
  "interference.description",
  "ejection.reason",
  "game.suspend.reason",
  "game.start.umpires[].name",
] as const;

const FIELD_LABELS: Record<string, string> = {
  "note.text": "Nota",
  "note.tags": "Etiquetas de la nota",
  "ball_in_play.description": "Descripción de la jugada",
  "ball_in_play.raw": "Texto original de la jugada",
  "amendment.note": "Nota de la corrección",
  "discrepancy.resolution": "Resolución de la discrepancia",
  "interference.description": "Descripción de la interferencia",
  "ejection.reason": "Motivo de la expulsión",
  "game.suspend.reason": "Motivo de la suspensión",
  "game.start.umpires[].name": "Nombre de árbitro",
};

export function redactionFieldLabel(field: string, t: Translate = es): string {
  const key = `admin.privacy.field.${field}`;
  const label = t(key);
  return label === key ? FIELD_LABELS[field] ?? field : label;
}

export interface DisplayableRosterEntry {
  firstName: string;
  lastName: string;
  displayName: string;
}

/**
 * Names the API still returns win; masked entries fall back to their public
 * label. `identified` only controls the notice, never the name itself.
 */
export function visibleRosterName(entry: DisplayableRosterEntry): string {
  const full = `${entry.firstName} ${entry.lastName}`.trim();
  return full || entry.displayName.trim() || "—";
}

export interface RedactionHitKey {
  gameId: string;
  eventId: string;
  field: string;
}

/** Drops the hit that was just redacted so stale search results cannot be redacted twice. */
export function withoutRedactedHit<T extends RedactionHitKey>(
  hits: T[],
  target: RedactionHitKey | null | undefined,
): T[] {
  if (!target) return hits;
  return hits.filter(
    (hit) =>
      hit.gameId !== target.gameId ||
      hit.eventId !== target.eventId ||
      hit.field !== target.field,
  );
}

export interface PrivacyFailure {
  status: number;
  detail?: string | null;
}

function detailOf(error: PrivacyFailure): string {
  return (error.detail ?? "").toLowerCase();
}

export function redactionErrorMessage(
  error: PrivacyFailure,
  t: Translate = es,
): string {
  if (error.status === 0) return t("admin.privacy.error.connect");
  if (error.status === 401) return t("admin.privacy.error.unauthorized");
  if (error.status === 403) return t("admin.privacy.error.forbidden");
  if (error.status === 404) return t("admin.privacy.error.notFound");
  if (error.status === 409 || detailOf(error).includes("already redacted")) {
    return t("admin.privacy.error.already");
  }
  if (error.status === 400) return t("admin.privacy.error.invalid");
  return t("admin.privacy.error.generic");
}

export function guardianEraseErrorMessage(
  error: PrivacyFailure,
  t: Translate = es,
): string {
  if (error.status === 409 || detailOf(error).includes("consent is active")) {
    return t("admin.catalog.players.guardianErase.activeConsent");
  }
  if (error.status === 0) {
    return t("admin.catalog.players.guardianErase.errorConnect");
  }
  if (error.status === 401) return t("admin.privacy.error.unauthorized");
  if (error.status === 403) {
    return t("admin.catalog.players.guardianErase.errorForbidden");
  }
  if (error.status === 404) {
    return t("admin.catalog.players.guardianErase.errorNotFound");
  }
  return t("admin.catalog.players.guardianErase.errorGeneric");
}
