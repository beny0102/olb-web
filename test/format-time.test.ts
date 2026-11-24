import { describe, expect, it } from "vitest";
import { formatScheduledStart, formatTime } from "../src/lib/format";

describe("deterministic dates", () => {
  it("renders timestamps in the configured league zone, not the host zone", () => {
    expect(formatTime("2026-03-14T23:00:00.000Z", "en-US")).toContain("05:00");
    expect(formatScheduledStart("2026-03-14T23:00:00.000Z", "en-US")).toContain(
      "17:00",
    );
  });
});
