import { describe, expect, it } from "vitest";
import { eventDetail, reasonLabel } from "@/lib/format";
import { createTranslator } from "@/lib/i18n";
import {
  REDACTED_TEXT,
  displayFreeText,
  isRedactedText,
} from "@/lib/privacy";
import type { Event } from "@/lib/types";

const es = createTranslator("es");
const en = createTranslator("en");

describe("redacted free text", () => {
  it("recognizes the API marker and replaces it with localized copy", () => {
    expect(isRedactedText(REDACTED_TEXT)).toBe(true);
    expect(isRedactedText("plain note")).toBe(false);
    expect(displayFreeText(REDACTED_TEXT, es)).toBe("Texto privado");
    expect(displayFreeText(REDACTED_TEXT, en)).toBe("Private text");
    expect(displayFreeText("plain note", es)).toBe("plain note");
    expect(displayFreeText("", es)).toBeNull();
  });

  it("localizes a redacted note and suspending reason", () => {
    const note = {
      type: "note",
      payload: { text: REDACTED_TEXT },
    } as unknown as Event;
    expect(eventDetail(note, es)).toBe("Texto privado");
    expect(eventDetail(note, en)).toBe("Private text");
    expect(reasonLabel(REDACTED_TEXT, es)).toBe("Texto privado");
  });
});
