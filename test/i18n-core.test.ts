import { describe, expect, it } from "vitest";
import {
  DEFAULT_LOCALE,
  LOCALE_TAG,
  MESSAGES,
  createTranslator,
  isLocale,
  resolveLocale,
} from "@/lib/i18n";

describe("i18n catalogs", () => {
  it("has the same keys in Spanish and English", () => {
    const missingEnglish = Object.keys(MESSAGES.es).filter((key) => !(key in MESSAGES.en));
    const missingSpanish = Object.keys(MESSAGES.en).filter((key) => !(key in MESSAGES.es));
    expect(missingEnglish).toEqual([]);
    expect(missingSpanish).toEqual([]);
  });

  it("has no empty messages", () => {
    for (const locale of ["es", "en"] as const) {
      const empty = Object.entries(MESSAGES[locale])
        .filter(([, value]) => value.trim() === "")
        .map(([key]) => key);
      expect(empty, `${locale} empty keys`).toEqual([]);
    }
  });

  it("keeps the same interpolation placeholders in both locales", () => {
    const placeholders = (value: string) =>
      [...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
    for (const key of Object.keys(MESSAGES.es)) {
      expect(placeholders(MESSAGES.en[key] ?? ""), key).toEqual(
        placeholders(MESSAGES.es[key] ?? ""),
      );
    }
  });

  it("interpolates values and falls back to Spanish for a missing English key", () => {
    expect(createTranslator("es")("common.language")).toBe("Idioma");
    expect(createTranslator("en")("common.language")).toBe("Language");
    expect(createTranslator("en")("format.outs.other", { count: 3 })).toContain("3");
  });

  it("resolves only supported locales", () => {
    expect(resolveLocale("en")).toBe("en");
    expect(resolveLocale("fr")).toBe(DEFAULT_LOCALE);
    expect(resolveLocale(undefined)).toBe(DEFAULT_LOCALE);
    expect(isLocale("es")).toBe(true);
    expect(LOCALE_TAG.es).toBe("es-MX");
    expect(LOCALE_TAG.en).toBe("en-US");
  });
});
