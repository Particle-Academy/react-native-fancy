// Turns react-fancy's theme tokens into plain colours React Native can read.
//
//   node scripts/build-theme.mjs           write src/theme/tokens.generated.ts
//   node scripts/build-theme.mjs --check   exit 1 when that file is out of date
//
// Two inputs, both installed packages, nothing typed by hand here:
//   - @particle-academy/react-fancy: the token names and their CSS values
//   - tailwindcss/theme.css (react-fancy's own peer): what --color-zinc-900 and
//     --radius-2xl stand for
// Anything this script cannot turn into a plain value stops it. A token that
// silently became `undefined` would only show up as a black screen on a phone.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PRIMITIVE_SCALES, PRIMITIVE_SHADES, SHAPE_TOKENS, THEME_TOKENS } from "@particle-academy/react-fancy";

const require = createRequire(import.meta.url);
const OUT = fileURLToPath(new URL("../src/theme/tokens.generated.ts", import.meta.url));

// How a web token is used here when a phone has no equal for its web meaning.
const NOTES = {
  "surface-hover": "A phone has no hover: this is the fill while a finger is down, and the `flat` card.",
  focus: "The border of the field being typed in. There is no focus ring.",
  accent: "Phones have no `accent-color`: this is the fill of an `active` Button and the text cursor.",
  "text-faint": "Too light for text (under 4.5:1), so no component writes text in it.",
  "modal-header-bg": "The Sheet header's fill. Transparent: the sheet's surface shows through.",
  "modal-header-text": "The Sheet header's title. Follows `text` unless it is set itself.",
  "radius-modal": "The Sheet's top corners, in points.",
};

const themeCss = readFileSync(require.resolve("tailwindcss/theme.css"), "utf8");
const cssVariables = new Map([...themeCss.matchAll(/(--[a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));

/** The CSS Color 4 conversion, clipped to sRGB per channel as browsers do on an sRGB screen. */
function oklchToRgb(l, c, h) {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
    -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
    -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
  ].map((v) => {
    const encoded = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
    return Math.round(Math.min(1, Math.max(0, encoded)) * 255);
  });
}

/** A CSS colour to `{ rgb, alpha }`, following var() and the one color-mix() form the tokens use. */
function parseColor(css) {
  const value = css.trim();
  if (value === "transparent") return { rgb: [0, 0, 0], alpha: 0 };

  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value);
  if (hex) {
    const full = hex[1].length === 3 ? [...hex[1]].map((d) => d + d).join("") : hex[1];
    return { rgb: [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)), alpha: 1 };
  }

  const oklch = /^oklch\(([\d.]+)%\s+([\d.]+)\s+([\d.]+|none)\)$/.exec(value);
  // `none` is how a grey without a hue is written.
  if (oklch) {
    const hue = oklch[3] === "none" ? 0 : Number(oklch[3]);
    return { rgb: oklchToRgb(Number(oklch[1]) / 100, Number(oklch[2]), hue), alpha: 1 };
  }

  const variable = /^var\((--[a-z0-9-]+)(?:,(.*))?\)$/.exec(value);
  if (variable) {
    const known = cssVariables.get(variable[1]) ?? variable[2];
    if (known === undefined) throw new Error(`Unknown CSS variable ${variable[1]}`);
    return parseColor(known);
  }

  // Mixing with `transparent` keeps the colour and scales its alpha.
  const mix = /^color-mix\(in oklab,\s*(.+)\s+([\d.]+)%,\s*transparent\)$/.exec(value);
  if (mix) {
    const base = parseColor(mix[1]);
    return { rgb: base.rgb, alpha: base.alpha * (Number(mix[2]) / 100) };
  }

  throw new Error(`Cannot turn "${css}" into a plain colour. Teach scripts/build-theme.mjs this form.`);
}

function nativeColor(css) {
  const { rgb, alpha } = parseColor(css);
  if (alpha === 1) return `#${rgb.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  return `rgba(${rgb.join(", ")}, ${alpha})`;
}

/** A CSS length to points, at the web's 16px root size. */
function points(css) {
  const variable = /^var\((--[a-z0-9-]+)\)$/.exec(css);
  const value = variable ? cssVariables.get(variable[1]) : css;
  const rem = /^([\d.]+)rem$/.exec(value ?? "");
  const px = /^([\d.]+)px$/.exec(value ?? "");
  if (!rem && !px) throw new Error(`Cannot turn "${css}" into points.`);
  return rem ? Number(rem[1]) * 16 : Number(px[1]);
}

/** `var(--fancy-text,...)` means "whatever `text` is", which an override of `text` must reach. */
function aliasOf(css) {
  const m = /^var\((--fancy-[a-z-]+)/.exec(css);
  if (!m) return null;
  const hit = Object.entries(THEME_TOKENS).find(([, t]) => t.variable === m[1] || t.darkVariable === m[1]);
  if (!hit) throw new Error(`${m[1]} is not a theme token.`);
  return hit[0];
}

function generate() {
  // By path: react-fancy does not export its package.json.
  const manifest = new URL("../package.json", pathToFileURL(require.resolve("@particle-academy/react-fancy")));
  const { version } = JSON.parse(readFileSync(manifest, "utf8"));
  const lines = [
    `// GENERATED by scripts/build-theme.mjs from @particle-academy/react-fancy ${version}. Do not edit.`,
    "// Run `npm run theme` to write it again. tests/theme-tokens.test.ts fails when it is out of date.",
    "",
  ];
  const roles = Object.entries(THEME_TOKENS);
  for (const mode of ["light", "dark"]) {
    lines.push(`export const ${mode.toUpperCase()}_COLORS = {`);
    for (const [role, token] of roles) {
      if (mode === "light" && NOTES[role]) lines.push(`  // ${NOTES[role]}`);
      lines.push(`  "${role}": "${nativeColor(token[mode])}",`);
    }
    lines.push(mode === "light" ? "} as const;" : "} as const satisfies Record<keyof typeof LIGHT_COLORS, string>;", "");
  }

  lines.push("/** Tokens that follow another token until they are set themselves. */");
  lines.push("export const COLOR_ALIASES = {");
  for (const [role, token] of roles) if (aliasOf(token.light)) lines.push(`  "${role}": "${aliasOf(token.light)}",`);
  lines.push("} as const;", "");

  lines.push("/** Sizes in points. */", "export const SHAPE = {");
  for (const [role, token] of Object.entries(SHAPE_TOKENS)) {
    if (NOTES[role]) lines.push(`  // ${NOTES[role]}`);
    lines.push(`  "${role}": ${points(token.value)},`);
  }
  lines.push("} as const;", "");

  lines.push("export const PALETTE = {");
  for (const [scale, { hue }] of Object.entries(PRIMITIVE_SCALES)) {
    lines.push(`  ${scale}: {`);
    for (const shade of PRIMITIVE_SHADES) lines.push(`    ${shade}: "${nativeColor(`var(--color-${hue}-${shade})`)}",`);
    lines.push("  },");
  }
  lines.push("} as const;", "");
  return lines.join("\n");
}

const wanted = generate();
if (process.argv.includes("--check")) {
  let committed = "";
  try {
    committed = readFileSync(OUT, "utf8").split("\r\n").join("\n");
  } catch {}
  if (committed !== wanted) {
    console.error("src/theme/tokens.generated.ts does not match react-fancy's tokens. Run `npm run theme`.");
    process.exit(1);
  }
  console.log("src/theme/tokens.generated.ts matches react-fancy's tokens.");
} else {
  writeFileSync(OUT, wanted);
  console.log(`Wrote ${OUT}`);
}
