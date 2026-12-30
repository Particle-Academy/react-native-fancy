import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { COLOR_ALIASES, DARK_COLORS, LIGHT_COLORS, PALETTE, SHAPE } from "../src/theme/tokens.generated";
import { contrast } from "./helpers";

test("the committed theme file is what react-fancy's tokens generate", () => {
  const run = spawnSync(process.execPath, [join(__dirname, "../scripts/build-theme.mjs"), "--check"], { encoding: "utf8" });
  expect(run.stderr).toBe("");
  expect(run.status).toBe(0);
});

test("every value is a plain colour", () => {
  const plain = /^(#[0-9a-f]{6}|rgba[(][0-9]+, [0-9]+, [0-9]+, [0-9.]+[)])$/;
  const all = [LIGHT_COLORS, DARK_COLORS, ...Object.values(PALETTE)].flatMap((set) => Object.values(set));
  expect(all.length).toBeGreaterThan(90);
  for (const value of all) expect(value).toMatch(plain);
});

// Known answers, so a wrong conversion cannot pass by agreeing with itself.
test("the conversion gives the colours a browser shows", () => {
  expect(LIGHT_COLORS.text).toBe("#18181b");
  expect(LIGHT_COLORS.accent).toBe("#155dfc");
  expect(LIGHT_COLORS.error).toBe("#e7000b");
  expect(DARK_COLORS.input).toBe("#1e1e24");
  expect(DARK_COLORS["surface-hover"]).toBe("rgba(39, 39, 42, 0.5)");
  expect(SHAPE["radius-modal"]).toBe(16);
  expect(COLOR_ALIASES["modal-header-text"]).toBe("text");
});

const PAIRS: Array<[keyof typeof LIGHT_COLORS, Array<keyof typeof LIGHT_COLORS>]> = [
  ["text", ["surface", "surface-muted", "surface-hover", "input"]],
  ["text-soft", ["surface", "surface-muted", "surface-hover", "input"]],
  ["text-subtle", ["surface", "surface-muted", "surface-hover", "input"]],
  // Not on surface-muted: it is 4.39:1 there in light, so components use text-subtle instead.
  ["text-muted", ["surface", "surface-hover", "input"]],
  ["error", ["surface", "surface-hover", "input"]],
  ["on-success", ["success"]],
  ["modal-header-text", ["surface"]],
];

describe.each([
  ["light", LIGHT_COLORS],
  ["dark", DARK_COLORS],
] as const)("%s token pairs", (_mode, colors) => {
  test.each(PAIRS.flatMap(([text, backgrounds]) => backgrounds.map((b) => [text, b] as const)))(
    "%s on %s is at least 4.5:1",
    (text, background) => {
      expect(contrast(colors[text], colors[background], colors.surface)).toBeGreaterThanOrEqual(4.5);
    },
  );

  test("field outlines are at least 3:1", () => {
    expect(contrast(colors["border-strong"], colors.input)).toBeGreaterThanOrEqual(3);
  });
});
