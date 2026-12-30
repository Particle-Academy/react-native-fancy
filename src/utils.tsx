import { Children, type ReactNode } from "react";
import type { StyleProp, TextStyle } from "react-native";
import { Text, type TextProps } from "./components/Text";

/** The smallest touch target, in points. */
export const TOUCH = 44;

export type Size = "xs" | "sm" | "md" | "lg" | "xl";

/** `save` + `label` is `save-label`. No testID given means none on the parts either. */
export function partId(testID: string | undefined, part: string): string | undefined {
  return testID === undefined ? undefined : `${testID}-${part}`;
}

/** Words drawn as text; anything else as it is. React Native cannot draw a bare string. */
export function textOr(children: ReactNode, props?: Omit<TextProps, "children" | "style"> & { style?: StyleProp<TextStyle> }): ReactNode {
  const parts = Children.toArray(children);
  const words = parts.length > 0 && parts.every((c) => typeof c === "string" || typeof c === "number");
  return words ? <Text {...props}>{parts.join("")}</Text> : children;
}
