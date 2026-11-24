import { describe, expect, it } from "vitest";
import { createTranslator } from "../src/lib/i18n";
import { portalEn, portalEs } from "../src/lib/i18n/messages/portal";

describe("portal catalog", () => {
  it("keeps Spanish and English on the same keys", () => {
    expect(Object.keys(portalEs).sort()).toEqual(Object.keys(portalEn).sort());
  });

  it("namespaces every key under portal.", () => {
    for (const key of Object.keys(portalEs)) {
      expect(key.startsWith("portal.")).toBe(true);
    }
    for (const key of Object.keys(portalEn)) {
      expect(key.startsWith("portal.")).toBe(true);
    }
  });

  it("has representative copy in both catalogs", () => {
    const keys = [
      "portal.header.homeLabel",
      "portal.nav.games",
      "portal.header.contract",
      "portal.game.apiOffline",
      "portal.teams.rosterEmpty",
      "portal.feed.empty",
      "portal.pitch.empty",
      "portal.notFound.pageTitle",
    ];
    for (const key of keys) {
      expect(portalEs[key]).toBeTruthy();
      expect(portalEn[key]).toBeTruthy();
    }
  });

  it("differs between locales on public copy", () => {
    const keys = [
      "portal.header.tagline",
      "portal.nav.games",
      "portal.game.apiOffline",
      "portal.teams.rosterEmpty",
      "portal.feed.empty",
      "portal.pitch.empty",
      "portal.notFound.pageTitle",
      "portal.summary.note",
    ];
    for (const key of keys) {
      expect(portalEn[key]).not.toBe(portalEs[key]);
    }
  });
});

describe("portal translator", () => {
  const en = createTranslator("en");

  it("interpolates game and player counts", () => {
    expect(en("portal.feed.countOther", { count: 4 })).toBe("4 events");
    expect(en("portal.teams.rosterCountOne", { count: 1 })).toBe("1 player");
  });

  it("interpolates the pitch break distance", () => {
    expect(en("portal.pitch.break", { distance: 12 })).toBe("12 cm of break");
  });

  it("interpolates the contract version", () => {
    expect(en("portal.header.contract", { version: "1.0.0" })).toBe("Contract 1.0.0");
  });
});
