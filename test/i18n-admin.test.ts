import { describe, expect, it } from "vitest";
import { createTranslator } from "../src/lib/i18n";
import { adminEn, adminEs } from "../src/lib/i18n/messages/admin";

describe("admin catalog", () => {
  it("keeps Spanish and English on the same keys", () => {
    expect(Object.keys(adminEs).sort()).toEqual(Object.keys(adminEn).sort());
  });

  it("namespaces every key under admin.", () => {
    for (const key of Object.keys(adminEs)) {
      expect(key.startsWith("admin.")).toBe(true);
    }
    for (const key of Object.keys(adminEn)) {
      expect(key.startsWith("admin.")).toBe(true);
    }
  });

  it("preserves the Spanish administration copy", () => {
    expect(adminEs["admin.console.badge"]).toBe("Consola de liga");
    expect(adminEs["admin.console.title"]).toBe("Administración");
    expect(adminEs["admin.catalog.players.title"]).toBe(
      "Jugadores de la organización",
    );
    expect(adminEs["admin.onboarding.ready.title"]).toBe("Liga lista para operar");
    expect(adminEs["admin.transfer.import.preview"]).toBe("Previsualizar");
    expect(adminEs["admin.users.create.success.one"]).toBe(
      "Usuario creado con {count} membresía.",
    );
    expect(adminEs["admin.users.create.success.other"]).toBe(
      "Usuario creado con {count} membresías.",
    );
    expect(adminEs["admin.csv.fixRows.other"]).toBe(
      "Corrige {count} filas antes de previsualizar.",
    );
  });

  it("translates representative administration copy into English", () => {
    expect(adminEn["admin.console.badge"]).toBe("League console");
    expect(adminEn["admin.console.title"]).toBe("Administration");
    expect(adminEn["admin.catalog.players.title"]).toBe(
      "Organization players",
    );
    expect(adminEn["admin.onboarding.ready.title"]).toBe(
      "League ready to operate",
    );
    expect(adminEn["admin.users.create.success.one"]).toBe(
      "User created with {count} membership.",
    );
    expect(adminEn["admin.users.create.success.other"]).toBe(
      "User created with {count} memberships.",
    );
    expect(adminEn["admin.users.table.name"]).toBe("Name");
  });

  it("differs between locales on administration copy", () => {
    const keys = [
      "admin.console.badge",
      "admin.console.enrollments",
      "admin.console.usersLink",
      "admin.catalog.players.title",
      "admin.catalog.players.consentDisclaimer",
      "admin.onboarding.ready.title",
      "admin.transfer.import.preview",
      "admin.users.create.success.other",
      "admin.users.table.name",
      "admin.game.status.scheduled",
      "admin.role.orgAdmin",
      "admin.scope.teamSeason",
    ];
    for (const key of keys) {
      expect(adminEn[key]).not.toBe(adminEs[key]);
    }
  });
});

describe("admin translator", () => {
  const en = createTranslator("en");
  const es = createTranslator("es");

  it("interpolates count copy with singular and plural keys", () => {
    const success = (count: number): string =>
      en(count === 1 ? "admin.users.create.success.one" : "admin.users.create.success.other", {
        count,
      });

    expect(success(1)).toBe("User created with 1 membership.");
    expect(success(3)).toBe("User created with 3 memberships.");
    expect(en("admin.csv.fixRows.other", { count: 2 })).toBe(
      "Fix 2 rows before previewing.",
    );
  });

  it("interpolates entity names", () => {
    expect(en("admin.game.status.scheduled")).toBe("Scheduled");
    expect(en("admin.catalog.players.consentGranted", { name: "Ana Pérez" })).toBe(
      "Public name authorized for Ana Pérez.",
    );
    expect(es("admin.users.create.success.other", { count: 2 })).toBe(
      "Usuario creado con 2 membresías.",
    );
  });

  it("falls back to Spanish when an English value is absent", () => {
    const fallback = createTranslator("en");
    expect(fallback("admin.console.title")).toBe("Administration");
    expect(fallback("admin.missing.key")).toBe("admin.missing.key");
  });
});
