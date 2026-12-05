import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const manifest = JSON.parse(
  readFileSync(
    new URL("../public/score/manifest.webmanifest", import.meta.url),
    "utf8",
  ),
) as { icons: Array<{ src: string; sizes: string; type: string; purpose: string }> };

describe("scorer PWA icons", () => {
  it("ships every PNG size the manifest declares", () => {
    const pngs = manifest.icons.filter((entry) => entry.type === "image/png");
    expect(pngs.map((entry) => entry.sizes)).toEqual([
      "192x192",
      "512x512",
      "512x512",
    ]);

    for (const icon of pngs) {
      const bytes = readFileSync(new URL(`../public${icon.src}`, import.meta.url));
      expect(bytes.subarray(1, 4).toString("ascii")).toBe("PNG");
      expect(`${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`).toBe(icon.sizes);
    }
  });

  it("keeps an SVG any-purpose icon and a maskable PNG", () => {
    expect(
      manifest.icons.some(
        (entry) => entry.type === "image/svg+xml" && entry.purpose === "any",
      ),
    ).toBe(true);
    expect(
      manifest.icons.some(
        (entry) => entry.type === "image/png" && entry.purpose === "maskable",
      ),
    ).toBe(true);
  });
});
