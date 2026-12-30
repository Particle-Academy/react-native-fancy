import { COLOR_ALIASES, DARK_COLORS, LIGHT_COLORS, PALETTE, SHAPE } from "./tokens.generated";

/** A token name, the same as react-fancy's `ThemeTokenRole`. */
export type ThemeTokenRole = keyof typeof LIGHT_COLORS;
export type ShapeTokenRole = keyof typeof SHAPE;
export type PaletteScale = keyof typeof PALETTE;
export type PaletteShade = keyof (typeof PALETTE)["neutral"];

export type ThemeColors = Record<ThemeTokenRole, string>;
export type ThemePalette = Record<PaletteScale, Record<PaletteShade, string>>;
export type ThemeShape = Record<ShapeTokenRole, number>;

/** Your own values. Colours are React Native colours: no CSS variables, no oklch. */
export interface ThemeTokens {
  light?: Partial<ThemeColors>;
  dark?: Partial<ThemeColors>;
  /** One set for both modes, as on the web: a component picks the step that fits the mode. */
  palette?: { [S in PaletteScale]?: Partial<Record<PaletteShade, string>> };
  shape?: Partial<ThemeShape>;
}

export interface Theme {
  mode: "light" | "dark";
  colors: ThemeColors;
  palette: ThemePalette;
  shape: ThemeShape;
  /** The colour tokens you set for this mode; the rest are the kit's own. */
  overridden: ReadonlySet<ThemeTokenRole>;
}

/** Leaves out what is `undefined`, which would paint black instead of the kit's colour. */
function given<T extends object>(values: T | undefined): Partial<T> {
  return Object.fromEntries(Object.entries(values ?? {}).filter(([, value]) => value !== undefined)) as Partial<T>;
}

export function buildTheme(mode: "light" | "dark", tokens: ThemeTokens = {}): Theme {
  const own: Partial<ThemeColors> = given(tokens[mode]);
  const colors: ThemeColors = { ...(mode === "dark" ? DARK_COLORS : LIGHT_COLORS), ...own };
  for (const [role, source] of Object.entries(COLOR_ALIASES) as Array<[ThemeTokenRole, ThemeTokenRole]>) {
    if (own[role] === undefined) colors[role] = colors[source];
  }
  const palette = Object.fromEntries(
    (Object.keys(PALETTE) as PaletteScale[]).map((scale) => [scale, { ...PALETTE[scale], ...given(tokens.palette?.[scale]) }]),
  ) as ThemePalette;
  return {
    mode,
    colors,
    palette,
    shape: { ...SHAPE, ...given(tokens.shape) },
    overridden: new Set(Object.keys(own) as ThemeTokenRole[]),
  };
}

export type TextColor = "default" | "muted" | "accent" | "danger" | "success";

/**
 * The colour of text on the app's surface, or (`onMuted`) on a `surface-muted` fill.
 * There, light mode needs one step darker to stay at 4.5:1: `text-muted` is 4.39:1
 * and `error` 4.34:1 on it.
 */
export function textColor({ mode, colors, palette, overridden }: Theme, color: TextColor, onMuted = false): string {
  const dark = mode === "dark";
  switch (color) {
    case "default":
      return colors.text;
    case "muted":
      return onMuted && !overridden.has("text-muted") ? colors["text-subtle"] : colors["text-muted"];
    case "accent":
      return dark ? palette.info[400] : palette.info[onMuted ? 700 : 600];
    case "danger":
      return onMuted && !dark && !overridden.has("error") ? palette.danger[700] : colors.error;
    case "success":
      // The web's emerald-600 is 3.67:1 on white; 700 is 5.36:1.
      return dark ? palette.success[400] : palette.success[700];
  }
}
