import type { Translate } from "./i18n/types";

/**
 * The API's only marker for free text the viewer may not read. Kept in one
 * place so every renderer checks the same literal.
 */
export const REDACTED_TEXT = "[redacted]";

export function isRedactedText(value: string | null | undefined): boolean {
  return value?.trim() === REDACTED_TEXT;
}

export function privateTextLabel(t?: Translate): string {
  if (!t) return "Texto privado";
  const label = t("privacy.privateText");
  return label === "privacy.privateText" ? "Texto privado" : label;
}

/**
 * Returns null for missing text and the localized muted label for a redacted
 * marker, so callers never print the raw placeholder.
 */
export function displayFreeText(
  value: string | null | undefined,
  t?: Translate,
): string | null {
  if (value === null || value === undefined || value.trim() === "") return null;
  return isRedactedText(value) ? privateTextLabel(t) : value;
}
