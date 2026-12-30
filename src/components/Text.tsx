import type { ComponentRef, Ref } from "react";
import { Text as NativeText, type TextProps as NativeTextProps, type TextStyle } from "react-native";
import type { TextColor } from "../theme/theme";
import { useTextColor } from "../theme/ThemeProvider";

export type TextSize = "xs" | "sm" | "md" | "lg";
export type TextWeight = "normal" | "medium" | "semibold" | "bold";

export interface TextProps extends Omit<NativeTextProps, "ref"> {
  size?: TextSize;
  weight?: TextWeight;
  color?: TextColor;
  ref?: Ref<ComponentRef<typeof NativeText>>;
}

export const TEXT_SIZE: Record<TextSize | "xl", { fontSize: number; lineHeight: number }> = {
  xs: { fontSize: 12, lineHeight: 16 },
  sm: { fontSize: 14, lineHeight: 20 },
  md: { fontSize: 16, lineHeight: 24 },
  lg: { fontSize: 18, lineHeight: 28 },
  xl: { fontSize: 20, lineHeight: 28 },
};

export const TEXT_WEIGHT: Record<TextWeight, TextStyle["fontWeight"]> = {
  normal: "400",
  medium: "500",
  semibold: "600",
  bold: "700",
};

export function Text({ size = "md", weight = "normal", color = "default", style, ...props }: TextProps) {
  const tint = useTextColor(color);
  return <NativeText {...props} style={[TEXT_SIZE[size], { fontWeight: TEXT_WEIGHT[weight], color: tint }, style]} />;
}
