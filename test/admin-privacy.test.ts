import { describe, expect, it } from "vitest";
import {
  REDACTION_FIELDS,
  guardianEraseErrorMessage,
  redactionErrorMessage,
  redactionFieldLabel,
  visibleRosterName,
  withoutRedactedHit,
} from "@/lib/admin-privacy";
import { createTranslator } from "@/lib/i18n";

const es = createTranslator("es");
const en = createTranslator("en");

describe("admin privacy helpers", () => {
  it("labels every redaction field in both locales", () => {
    for (const field of REDACTION_FIELDS) {
      expect(redactionFieldLabel(field, es)).not.toBe(field);
      expect(redactionFieldLabel(field, en)).not.toBe(field);
    }
    expect(redactionFieldLabel("note.text", es)).toBe("Nota");
    expect(redactionFieldLabel("note.text", en)).toBe("Note");
    expect(redactionFieldLabel("game.start.umpires[].name", es)).toBe(
      "Nombre de árbitro",
    );
    expect(redactionFieldLabel("unknown.field", es)).toBe("unknown.field");
  });

  it("prefers returned names and falls back to a public label", () => {
    const masked = { firstName: "", lastName: "", displayName: "#2" };
    expect(visibleRosterName(masked)).toBe("#2");
    expect(
      visibleRosterName({ firstName: "Ana", lastName: "Ruiz", displayName: "#2" }),
    ).toBe("Ana Ruiz");
    expect(
      visibleRosterName({ firstName: "", lastName: "", displayName: "" }),
    ).toBe("—");
  });

  it("maps redaction failures to localized copy", () => {
    expect(redactionErrorMessage({ status: 409 }, es)).toBe(
      "El campo ya estaba redactado.",
    );
    expect(redactionErrorMessage({ status: 400 }, en)).toBe(
      "The API rejected the request. Check the field and reason.",
    );
    expect(redactionErrorMessage({ status: 403 }, es)).toBe(
      "No tienes permiso para redactar texto en esta liga.",
    );
    expect(redactionErrorMessage({ status: 0 }, en)).toBe(
      "Could not reach the API. Check that it is running.",
    );
  });

  it("explains the active consent conflict before erasing guardian data", () => {
    expect(guardianEraseErrorMessage({ status: 409 }, es)).toBe(
      "Revoca el consentimiento antes de borrar los datos del tutor.",
    );
    expect(guardianEraseErrorMessage({ status: 500 }, en)).toBe(
      "Could not erase the guardian data.",
    );
  });

  it("drops only the redacted hit from stale search results", () => {
    const hits = [
      { gameId: "g1", eventId: "e1", field: "note.text", seq: 1, type: "note" },
      { gameId: "g1", eventId: "e1", field: "note.tags", seq: 1, type: "note" },
      { gameId: "g2", eventId: "e2", field: "note.text", seq: 2, type: "note" },
    ];
    const target = hits[0];
    expect(withoutRedactedHit(hits, target)).toEqual([hits[1], hits[2]]);
    expect(withoutRedactedHit(hits, null)).toBe(hits);
    expect(
      withoutRedactedHit(hits, { gameId: "g9", eventId: "e9", field: "note.text" }),
    ).toEqual(hits);
  });
});
