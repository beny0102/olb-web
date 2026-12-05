import { describe, expect, it } from "vitest";
import { createTranslator } from "../src/lib/i18n";
import { scorerEn, scorerEs } from "../src/lib/i18n/messages/scorer";
import { localGameStatusLabel, remoteGameStatusLabel } from "../src/lib/scorer/game-status";
import { finishTitle } from "../src/lib/scorer/finish";
import { proposalLabel } from "../src/lib/scorer/proposals";
import { roleLabel } from "../src/lib/scorer/roles";
import { initialState, type GameState } from "../src/lib/scorer/fold";
import { setupErrorMessage, validateSetupForm } from "../src/lib/setup";

describe("scorer catalog", () => {
  it("keeps Spanish and English on the same keys", () => {
    expect(Object.keys(scorerEs).sort()).toEqual(Object.keys(scorerEn).sort());
  });

  it("namespaces every key under scorer.", () => {
    for (const key of Object.keys(scorerEs)) {
      expect(key.startsWith("scorer.")).toBe(true);
    }
    for (const key of Object.keys(scorerEn)) {
      expect(key.startsWith("scorer.")).toBe(true);
    }
  });

  it("keeps the operator vocabulary in Spanish", () => {
    expect(scorerEs["scorer.pitch.ball"]).toBe("Bola");
    expect(scorerEs["scorer.score.finish"]).toBe("Finalizar");
    expect(scorerEs["scorer.score.undo"]).toBe("Deshacer");
    expect(scorerEs["scorer.sync.pending.other"]).toBe("{count} pendientes");
    expect(scorerEs["scorer.verify.sent"]).toBe("Propuesta enviada");
  });

  it("translates the same vocabulary into natural English", () => {
    expect(scorerEn["scorer.pitch.ball"]).toBe("Ball");
    expect(scorerEn["scorer.score.finish"]).toBe("Finish");
    expect(scorerEn["scorer.score.undo"]).toBe("Undo");
    expect(scorerEn["scorer.sync.pending.other"]).toBe("{count} pending");
    expect(scorerEn["scorer.verify.sent"]).toBe("Proposal sent");
  });

  it("differs between locales on operator-facing copy", () => {
    const keys = [
      "scorer.score.finish",
      "scorer.score.undo",
      "scorer.pitch.inPlay",
      "scorer.login.title",
      "scorer.sync.syncing",
      "scorer.readOnly.title",
      "scorer.setupWizard.submit",
      "scorer.offline.playing",
      "scorer.verify.yourName",
    ];
    for (const key of keys) {
      expect(scorerEn[key]).not.toBe(scorerEs[key]);
    }
  });
});

describe("scorer translator", () => {
  const en = createTranslator("en");
  const es = createTranslator("es");

  it("interpolates the verifier subtitle", () => {
    expect(en("scorer.verify.subtitle", { inning: 7, half: "Top" })).toBe(
      "Verifier mode · Inning 7 · Top",
    );
    expect(es("scorer.verify.subtitle", { inning: 7, half: "Alta" })).toBe(
      "Modo verificador · Entrada 7 · Alta",
    );
  });

  it("interpolates the pitch limit notice", () => {
    expect(en("scorer.score.pitchLimitReached", { limit: 95 })).toBe(
      "Pitch limit reached (95)",
    );
  });

  it("resolves singular and plural sync keys", () => {
    const pending = (count: number): string =>
      en(count === 1 ? "scorer.sync.pending.one" : "scorer.sync.pending.other", { count });
    expect(pending(1)).toBe("1 pending");
    expect(pending(4)).toBe("4 pending");
    expect(en("scorer.sync.events", { count: 2 })).toBe("2 events");
    expect(en("scorer.readOnly.pending.one")).toBe(
      "You have 1 local play that will not be sent with this role.",
    );
  });

  it("falls back to the key when neither catalog has it", () => {
    expect(en("scorer.test.missingKey")).toBe("scorer.test.missingKey");
    expect(es("scorer.test.missingKey")).toBe("scorer.test.missingKey");
  });
});

describe("scorer libs honor the translator", () => {
  const en = createTranslator("en");
  const state: GameState = { ...initialState, status: "live", inning: 9, half: "top" };

  it("localizes roles", () => {
    expect(roleLabel("scorer", en)).toBe("Scorekeeper");
    expect(roleLabel("scorer")).toBe("Anotador");
  });

  it("localizes game status labels", () => {
    expect(localGameStatusLabel("ready", en)).toBe("Ready");
    expect(remoteGameStatusLabel("suspended", en)).toBe("Suspended");
    expect(remoteGameStatusLabel("scheduled")).toBe("Programado");
  });

  it("localizes finish and proposal labels", () => {
    expect(finishTitle("completed", en)).toBe("Finish game");
    expect(finishTitle("completed")).toBe("Finalizar juego");
    expect(proposalLabel({ kind: "pitch", call: "C" }, en)).toBe("Strike");
    expect(proposalLabel({ kind: "outcome", code: "FC" }, en)).toBe("FC");
  });

  it("localizes setup validation and API failures", () => {
    const errors = validateSetupForm(
      {
        token: "",
        organizationName: "",
        organizationSlug: "Bad Slug",
        adminName: "",
        adminEmail: "not-an-email",
        adminPassword: "short",
        confirmPassword: "different",
      },
      en,
    );
    expect(errors.token).toBe("The setup token is required.");
    expect(errors.organizationSlug).toContain("lowercase");
    expect(errors.adminPassword).toContain("12");
    expect(setupErrorMessage(401, en)).toBe("Invalid setup token.");
    expect(setupErrorMessage(409, en)).toContain("already configured");
    expect(setupErrorMessage(401)).toBe("Token de configuración inválido.");
  });

  it("keeps the situation context in the finish explanation", () => {
    const text = createTranslator("en")("scorer.finish.explanation.blocked", {
      situation: en("scorer.finish.situation", {
        inning: state.inning,
        half: "top",
        away: 2,
        home: 3,
      }),
    });
    expect(text).toContain("Inning 9 · top");
    expect(text).toContain("away 2 — home 3");
  });
});
