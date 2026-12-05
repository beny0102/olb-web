/**
 * JavaScript mirror of the design tokens that cannot be read from CSS.
 *
 * WebGL materials need colour values at construction time, so the pitch scene
 * cannot consume the Tailwind aliases or `var(--olb-*)`. Keep these values in
 * sync with `src/theme/tokens.css`; `test/theme-palette.test.ts` parses the
 * stylesheet and fails on any drift.
 */
export const THEME_COLORS = {
  band: "#111b31",
} as const;

export const PITCH_PALETTE = {
  field: "#0e3524",
  grid: "#1d5138",
  gridAlt: "#15402c",
  plate: "#e8e2cf",
  line: "#e06a45",
  chalk: "#d9d2bd",
  mound: "#174a32",
  warmLight: "#f2d8b0",
  ball: "#f5ead2",
  ballEmissive: "#e0cba0",
  coolLight: "#9fd4b4",
} as const;
