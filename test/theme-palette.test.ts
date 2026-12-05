import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PITCH_PALETTE, THEME_COLORS } from "@/theme/palette";

const tokensCss = readFileSync(
  new URL("../src/theme/tokens.css", import.meta.url),
  "utf8",
);

function token(name: string): string | null {
  const match = tokensCss.match(new RegExp(`--${name}:\\s*([^;]+);`));
  return match?.[1]?.trim() ?? null;
}

describe("theme palette", () => {
  it("mirrors the band token used by the score viewport", () => {
    expect(THEME_COLORS.band).toBe(token("olb-band"));
  });

  it.each([
    ["field", "olb-pitch-field"],
    ["grid", "olb-pitch-grid"],
    ["gridAlt", "olb-pitch-grid-alt"],
    ["plate", "olb-pitch-plate"],
    ["line", "olb-pitch-line"],
    ["chalk", "olb-pitch-chalk"],
    ["mound", "olb-pitch-mound"],
    ["warmLight", "olb-pitch-warm-light"],
    ["ball", "olb-pitch-ball"],
    ["ballEmissive", "olb-pitch-ball-emissive"],
    ["coolLight", "olb-pitch-cool-light"],
  ] as const)("keeps %s in sync with tokens.css", (paletteKey, tokenName) => {
    expect(PITCH_PALETTE[paletteKey]).toBe(token(tokenName));
  });

  it("keeps the score manifest colours in sync with the tokens", () => {
    const manifest = JSON.parse(
      readFileSync(
        new URL("../public/score/manifest.webmanifest", import.meta.url),
        "utf8",
      ),
    ) as { lang: string; theme_color: string; background_color: string };

    expect(manifest.lang).toBe("es");
    expect(manifest.theme_color).toBe(token("olb-band"));
    expect(manifest.background_color).toBe(token("olb-surface"));
  });
});
