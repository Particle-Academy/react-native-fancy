import type { ReactElement } from "react";
import { StyleSheet } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { ThemeProvider, type ThemeMode, type ThemeTokens } from "../src";

export type Mode = "light" | "dark";
export const MODES: Mode[] = ["light", "dark"];

/** Hidden parts too: what is hidden from a screen reader is still in the tree. */
export const HIDDEN = { includeHiddenElements: true } as const;

export async function renderIn(mode: ThemeMode, ui: ReactElement, tokens?: ThemeTokens) {
  return render(
    <ThemeProvider mode={mode} tokens={tokens}>
      {ui}
    </ThemeProvider>,
  );
}

export function part(testID: string) {
  return screen.getByTestId(testID, HIDDEN);
}

export function maybePart(testID: string) {
  return screen.queryByTestId(testID, HIDDEN);
}

type Style = Record<string, any>;

export function styleOf(element: { props: Record<string, any> }): Style {
  return (StyleSheet.flatten(element.props.style) ?? {}) as Style;
}

type Rgb = [number, number, number];

export function parse(color: string): { rgb: Rgb; alpha: number } {
  const hex = /^#([0-9a-f]{6})$/i.exec(color)?.[1];
  if (hex) return { rgb: [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb, alpha: 1 };
  const rgba = /^rgba[(]([0-9.]+), ([0-9.]+), ([0-9.]+), ([0-9.]+)[)]$/.exec(color);
  if (rgba) return { rgb: [Number(rgba[1]), Number(rgba[2]), Number(rgba[3])], alpha: Number(rgba[4]) };
  if (color === "transparent") return { rgb: [0, 0, 0], alpha: 0 };
  throw new Error(`Not a plain colour: ${color}`);
}

function over(top: string, under: Rgb): Rgb {
  const { rgb, alpha } = parse(top);
  return rgb.map((v, i) => v * alpha + under[i]! * (1 - alpha)) as Rgb;
}

function luminance(rgb: Rgb) {
  const [r, g, b] = rgb.map((v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(a: Rgb, b: Rgb) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** WCAG contrast of `text` on `background`, both on top of `page`. */
export function contrast(text: string, background: string, page = "#ffffff") {
  const under = over(background, parse(page).rgb);
  return ratio(over(text, under), under);
}

export interface Node {
  type: string;
  props: Record<string, any>;
  children: Array<Node | string> | null;
}

/** Every rendered host element, with the colour behind it and the text style it inherits. */
export function walk(visit: (node: Node, behind: Rgb, inherited: Style) => void, page: string) {
  const step = (node: Node | string, behind: Rgb, inherited: Style) => {
    if (typeof node === "string") return;
    const style = styleOf(node);
    const here = typeof style.backgroundColor === "string" ? over(style.backgroundColor, behind) : behind;
    const text = node.type === "Text" ? { ...inherited, ...style } : inherited;
    visit(node, here, text);
    for (const child of node.children ?? []) step(child, here, text);
  };
  const tree = screen.toJSON() as unknown as Node | Node[] | null;
  for (const root of Array.isArray(tree) ? tree : tree ? [tree] : []) step(root, parse(page).rgb, {});
}

/** Each piece of text on screen with its contrast against what is really behind it. */
export function textContrasts(page: string) {
  const found: Array<{ text: string; ratio: number }> = [];
  walk((node, behind, inherited) => {
    if (node.type === "Text") {
      const words = (node.children ?? []).filter((c) => typeof c === "string").join("");
      if (words) found.push({ text: words, ratio: ratio(over(inherited.color, behind), behind) });
    }
    if (node.type === "TextInput") {
      found.push({ text: `value of ${node.props.testID}`, ratio: ratio(over(styleOf(node).color, behind), behind) });
      found.push({
        text: `placeholder of ${node.props.testID}`,
        ratio: ratio(over(node.props.placeholderTextColor, behind), behind),
      });
    }
  }, page);
  return found;
}
