import { describe, expect, it } from "vitest";
import { createTranslator } from "../src/lib/i18n";
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  passwordPolicyErrorMessage,
} from "../src/lib/password-policy";

describe("password policy", () => {
  const es = createTranslator("es");
  const en = createTranslator("en");

  it("matches the API length limits", () => {
    expect(PASSWORD_MIN_LENGTH).toBe(12);
    expect(PASSWORD_MAX_LENGTH).toBe(128);
  });

  it("maps every documented API password message", () => {
    const cases = [
      ["password must be at least 12 characters", "passwordPolicy.min"],
      ["password must be at most 128 characters", "passwordPolicy.max"],
      ["password is too common", "passwordPolicy.common"],
      ["password must not match the account email", "passwordPolicy.email"],
      [
        "password must be a non-empty string of at most 128 characters",
        "passwordPolicy.empty",
      ],
    ] as const;

    for (const [detail, key] of cases) {
      expect(passwordPolicyErrorMessage(detail, es)).toBe(es(key));
      expect(passwordPolicyErrorMessage(` ${detail.toUpperCase()} `, en)).toBe(
        en(key),
      );
    }
  });

  it("returns null for unrelated or missing details", () => {
    expect(passwordPolicyErrorMessage(null, es)).toBeNull();
    expect(passwordPolicyErrorMessage("something else", es)).toBeNull();
  });
});
