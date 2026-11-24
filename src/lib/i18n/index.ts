import { DEFAULT_LOCALE, type Locale } from "./config";
import { adminEn, adminEs } from "./messages/admin";
import { commonEn, commonEs } from "./messages/common";
import { portalEn, portalEs } from "./messages/portal";
import { scorerEn, scorerEs } from "./messages/scorer";
import type { MessageCatalog, MessageValues, Translate } from "./types";

export * from "./config";
export type { MessageCatalog, MessageValues, Translate } from "./types";

export const MESSAGES: Record<Locale, MessageCatalog> = {
  es: { ...commonEs, ...portalEs, ...scorerEs, ...adminEs },
  en: { ...commonEn, ...portalEn, ...scorerEn, ...adminEn },
};

function interpolate(template: string, values?: MessageValues): string {
  if (!values) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = values[name];
    return value === undefined ? match : String(value);
  });
}

/**
 * Missing English keys fall back to Spanish, never to the raw key. A missing
 * key in both locales renders the key so a test or a screen makes the gap
 * obvious instead of showing an empty label.
 */
export function createTranslator(locale: Locale): Translate {
  return (key, values) => {
    const template =
      MESSAGES[locale][key] ??
      MESSAGES[DEFAULT_LOCALE][key] ??
      key;
    return interpolate(template, values);
  };
}
