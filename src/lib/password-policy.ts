import { createTranslator, type Translate } from "./i18n";

const es = createTranslator("es");

/** Mirrors the API policy: 12–128 characters and not equal to the email. */
export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 128;

const MESSAGE_KEYS: Record<string, string> = {
  "password must be at least 12 characters": "passwordPolicy.min",
  "password must be at most 128 characters": "passwordPolicy.max",
  "password is too common": "passwordPolicy.common",
  "password must not match the account email": "passwordPolicy.email",
  "password must be a non-empty string of at most 128 characters":
    "passwordPolicy.empty",
};

/**
 * Localized copy for a password 400 from the API, or null when the detail is
 * not one of the documented password policy messages.
 */
export function passwordPolicyErrorMessage(
  detail: string | null | undefined,
  t: Translate = es,
): string | null {
  const normalized = detail?.trim().toLowerCase();
  if (!normalized) return null;
  const key = MESSAGE_KEYS[normalized];
  return key ? t(key) : null;
}
