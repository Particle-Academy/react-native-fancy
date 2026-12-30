import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useColorScheme } from "react-native";
import { buildTheme, textColor, type TextColor, type Theme, type ThemeTokens } from "./theme";

export type ThemeMode = "light" | "dark" | "system";

export interface ThemeProviderProps {
  /** `"system"` (default) follows the phone's setting, also when it changes. */
  mode?: ThemeMode;
  /** Your own colours, per mode, on top of the kit's. Keep the object stable between renders. */
  tokens?: ThemeTokens;
  children: ReactNode;
}

const ThemeContext = createContext<Theme | null>(null);
const SYSTEM = { light: buildTheme("light"), dark: buildTheme("dark") };

/** Whether what is drawn here sits on a `surface-muted` fill. */
export const OnMutedContext = createContext(false);

export function ThemeProvider({ mode = "system", tokens, children }: ThemeProviderProps) {
  const phone = useColorScheme();
  const resolved = mode === "system" ? (phone === "dark" ? "dark" : "light") : mode;
  const theme = useMemo(() => buildTheme(resolved, tokens), [resolved, tokens]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

/** The theme in use. Without a `ThemeProvider` above: the kit's colours in the phone's mode. */
export function useTheme(): Theme {
  const theme = useContext(ThemeContext);
  const phone = useColorScheme();
  return theme ?? SYSTEM[phone === "dark" ? "dark" : "light"];
}

export function useTextColor(color: TextColor): string {
  return textColor(useTheme(), color, useContext(OnMutedContext));
}
