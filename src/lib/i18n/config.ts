export const LOCALES = ["es", "en"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "es";
export const LOCALE_COOKIE = "olb_locale";

export const LOCALE_LABEL: Record<Locale, string> = {
  es: "Español",
  en: "English",
};

/** BCP 47 tags used by `Intl`, not the short cookie value. */
export const LOCALE_TAG: Record<Locale, string> = {
  es: "es-MX",
  en: "en-US",
};

/**
 * Deterministic zone for server-rendered dates. Without it, the server's
 * timezone and the browser's timezone produce different text during hydration.
 * Leagues outside this zone set `NEXT_PUBLIC_TIME_ZONE` at build time.
 */
export const APP_TIME_ZONE =
  process.env.NEXT_PUBLIC_TIME_ZONE?.trim() || "America/Mexico_City";

export function isLocale(value: unknown): value is Locale {
  return value === "es" || value === "en";
}

export function resolveLocale(value: unknown): Locale {
  return isLocale(value) ? value : DEFAULT_LOCALE;
}
