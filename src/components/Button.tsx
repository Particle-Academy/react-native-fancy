import type { ComponentRef, ReactNode, Ref } from "react";
import { ActivityIndicator, Pressable, type PressableProps, type StyleProp, type View, type ViewStyle } from "react-native";
import type { Theme } from "../theme/theme";
import { useTheme } from "../theme/ThemeProvider";
import { partId, textOr, TOUCH, type Size } from "../utils";
import { Icon } from "./Icon";

export type ButtonVariant = "default" | "circle" | "ghost";
export type ButtonColor = "accent" | "info" | "success" | "warning" | "danger";
export type ButtonSize = Size;

export interface ButtonProps extends Omit<PressableProps, "children" | "style" | "disabled" | "ref"> {
  /** The label. Words are drawn as text; without words, give an `accessibilityLabel`. */
  children?: ReactNode;
  variant?: ButtonVariant;
  /** A meaning, not a hue. Wins over the state colours below. */
  color?: ButtonColor;
  size?: ButtonSize;
  /** On, in the accent colour. Announced as selected. */
  active?: boolean;
  /** On, in the success colour. Announced as selected. */
  checked?: boolean;
  /** Caution colours. */
  warn?: boolean;
  /** Name of a registered icon before the label. */
  icon?: string;
  /** Name of a registered icon after the label. */
  iconTrailing?: string;
  /** Shows a spinner in place of `icon`, announces busy and ignores presses. */
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  ref?: Ref<ComponentRef<typeof View>>;
}

interface Look {
  fill: string;
  pressed: string;
  border: string;
  text: string;
  icon: string;
}

const CLEAR = "transparent";

function solid(fill: string, edge: string, text: string): Look {
  // The finger-down fill is the border's step, as hover is on the web.
  return { fill, pressed: edge, border: edge, text, icon: text };
}

function ghost(theme: Theme, scale: "accent" | "info" | "success" | "warning" | "danger", filled = false): Look {
  const { [scale]: p } = theme.palette;
  const dark = theme.mode === "dark";
  const text = dark ? p[300] : p[700];
  const rest = dark ? p[950] : p[50];
  return { fill: filled ? rest : CLEAR, pressed: filled ? (dark ? p[900] : p[100]) : rest, border: CLEAR, text, icon: text };
}

/** The shades are react-fancy's, except where a comment says otherwise. */
function lookOf(theme: Theme, { variant, color, active, checked, warn }: ButtonProps): Look {
  const { colors, palette, overridden } = theme;
  const dark = theme.mode === "dark";

  if (variant === "ghost") {
    // 700 in light where the web has 600: amber-600 and emerald-600 text is under 4.5:1.
    if (color) return ghost(theme, color);
    if (checked) return ghost(theme, "success", true);
    if (active) return ghost(theme, "info", true);
    if (warn) return ghost(theme, "warning");
    return { fill: CLEAR, pressed: colors["surface-muted"], border: CLEAR, text: colors["text-soft"], icon: colors["text-soft"] };
  }

  const scale = color ?? (checked ? "success" : active ? "info" : null);
  if (active && !color && !checked && overridden.has("accent")) return solid(colors.accent, colors.accent, "#ffffff");
  if (scale === "warning") {
    const p = palette.warning;
    return dark ? solid(p[300], p[400], p[950]) : solid(p[400], p[500], p[950]);
  }
  if (scale === "success") {
    const p = palette.success;
    return dark ? solid(p[800], p[700], "#ffffff") : solid(p[700], p[800], "#ffffff");
  }
  if (scale) {
    const p = palette[scale];
    return dark ? solid(p[700], p[600], "#ffffff") : solid(p[600], p[700], "#ffffff");
  }
  if (warn) {
    const p = palette.warning;
    // Text 800 in light where the web has 700, to stay readable on the pressed fill.
    // Opaque 950 / 900 in dark, where the web lays 900 over the page at 30% / 50%.
    return dark
      ? { fill: p[950], pressed: p[900], border: p[700], text: p[300], icon: p[400] }
      : { fill: p[50], pressed: p[100], border: p[200], text: p[800], icon: p[600] };
  }
  return {
    fill: dark ? colors["surface-muted"] : colors.surface,
    pressed: dark ? palette.neutral[700] : colors["surface-hover"],
    border: colors.border,
    text: colors["text-soft"],
    icon: colors["text-muted"],
  };
}

const PADDING: Record<Size, number> = { xs: 8, sm: 10, md: 14, lg: 18, xl: 22 };
const HEIGHT: Record<Size, number> = { xs: TOUCH, sm: TOUCH, md: TOUCH, lg: 48, xl: 56 };
const LABEL = { xs: "xs", sm: "sm", md: "md", lg: "md", xl: "lg" } as const;
const ICON = { xs: "xs", sm: "sm", md: "sm", lg: "md", xl: "lg" } as const;

export function Button(props: ButtonProps) {
  const {
    children, variant = "default", color, size = "md", active, checked, warn, icon, iconTrailing,
    loading = false, disabled = false, accessibilityState, style, testID, ref, ...rest
  } = props;
  const look = lookOf(useTheme(), props);
  const off = disabled || loading;
  const circle = variant === "circle";

  return (
    <Pressable
      accessibilityRole="button"
      {...rest}
      ref={ref}
      testID={testID}
      disabled={off}
      accessibilityState={{
        ...accessibilityState,
        ...(off ? { disabled: true } : null),
        ...(loading ? { busy: true } : null),
        ...(active !== undefined || checked !== undefined ? { selected: Boolean(active || checked) } : null),
      }}
      style={({ pressed }) => [
        {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          minHeight: HEIGHT[size],
          minWidth: HEIGHT[size],
          paddingVertical: circle ? 4 : 8,
          paddingHorizontal: circle ? 4 : PADDING[size],
          borderRadius: circle ? 999 : 8,
          borderWidth: 1,
          borderColor: look.border,
          backgroundColor: pressed ? look.pressed : look.fill,
        },
        off && { opacity: 0.5 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={look.icon} testID={partId(testID, "spinner")} />
      ) : icon ? (
        <Icon name={icon} size={ICON[size]} color={look.icon} testID={partId(testID, "icon")} />
      ) : null}
      {textOr(children, {
        size: LABEL[size],
        weight: "medium",
        testID: partId(testID, "label"),
        style: { color: look.text, textAlign: "center", flexShrink: 1 },
      })}
      {iconTrailing ? (
        <Icon name={iconTrailing} size={ICON[size]} color={look.icon} testID={partId(testID, "icon-trailing")} />
      ) : null}
    </Pressable>
  );
}
