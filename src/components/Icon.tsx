import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import { useTheme } from "../theme/ThemeProvider";
import type { Size } from "../utils";
import { iconsVersion, resolveIcon, subscribeIcons } from "./icons";

export interface IconProps {
  /** Kebab-case name of a registered icon, such as `"arrow-right"`. */
  name?: string;
  size?: Size;
  /** Which registered set to look in. Default: the configured default set. */
  iconSet?: string;
  /** Default: the `text` token. A phone has no `currentColor` to inherit. */
  color?: string;
  /** Makes the icon an image with this name. Without it, screen readers skip the icon. */
  accessibilityLabel?: string;
  /** Drawn instead of a named icon. */
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export const ICON_SIZE: Record<Size, number> = { xs: 12, sm: 16, md: 20, lg: 24, xl: 32 };

const reported = new Set<string>();

export function Icon({ name, size = "md", iconSet, color, accessibilityLabel, children, style, testID }: IconProps) {
  const theme = useTheme();
  useSyncExternalStore(subscribeIcons, iconsVersion, iconsVersion);

  const Found = name && !children ? resolveIcon(name, iconSet) : null;
  const missing = name && !children && !Found ? name : null;

  useEffect(() => {
    if (!missing || typeof __DEV__ === "undefined" || !__DEV__ || reported.has(missing)) return;
    reported.add(missing);
    console.warn(
      `react-native-fancy: no icon is registered as "${missing}". For a Lucide icon: import it from ` +
        `"lucide-react-native/icons/${missing}" and pass it to registerIcons().`,
    );
  }, [missing]);

  const points = ICON_SIZE[size];
  const spoken = accessibilityLabel
    ? ({ accessible: true, role: "img", accessibilityLabel } as const)
    : ({ accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" } as const);

  return (
    <View
      {...spoken}
      testID={testID}
      style={[{ width: points, height: points, flexShrink: 0, alignItems: "center", justifyContent: "center" }, style]}
    >
      {children ?? (Found ? <Found size={points} color={color ?? theme.colors.text} /> : null)}
    </View>
  );
}
