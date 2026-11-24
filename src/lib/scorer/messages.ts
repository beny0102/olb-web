import type { Translate } from "@/lib/i18n/types";

/**
 * Catalog lookup with the current Spanish default as fallback. Scorer libs stay
 * usable without a translator (tests, background code) while the UI passes one.
 */
export function localized(
  t: Translate | undefined,
  key: string,
  fallback: string,
  values?: Record<string, string | number>,
): string {
  if (!t) return fallback;
  const value = t(key, values);
  return value === key ? fallback : value;
}

/** `key.one` / `key.other` for copy that carries a count. */
export function pluralKey(key: string, count: number): string {
  return count === 1 ? `${key}.one` : `${key}.other`;
}
