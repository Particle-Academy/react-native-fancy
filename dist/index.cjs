'use strict';

var react = require('react');
var reactNative = require('react-native');
var jsxRuntime = require('react/jsx-runtime');
var Svg = require('react-native-svg');

function _interopDefault (e) { return e && e.__esModule ? e : { default: e }; }

var Svg__default = /*#__PURE__*/_interopDefault(Svg);

// src/theme/ThemeProvider.tsx

// src/theme/tokens.generated.ts
var LIGHT_COLORS = {
  "surface": "#ffffff",
  "surface-muted": "#f4f4f5",
  "border": "#e4e4e7",
  "border-strong": "#71717b",
  "input": "#ffffff",
  "text": "#18181b",
  "text-soft": "#3f3f46",
  "text-muted": "#71717b",
  // Too light for text (under 4.5:1), so no component writes text in it.
  "text-faint": "#9f9fa9",
  "text-subtle": "#52525c",
  // A phone has no hover: this is the fill while a finger is down, and the `flat` card.
  "surface-hover": "#fafafa",
  // The border of the field being typed in. There is no focus ring.
  "focus": "#2b7fff",
  // Phones have no `accent-color`: this is the fill of an `active` Button and the text cursor.
  "accent": "#155dfc",
  "error": "#e7000b",
  "success": "#007a55",
  "on-success": "#ffffff",
  // The Sheet header's fill. Transparent: the sheet's surface shows through.
  "modal-header-bg": "rgba(0, 0, 0, 0)",
  // The Sheet header's title. Follows `text` unless it is set itself.
  "modal-header-text": "#18181b"
};
var DARK_COLORS = {
  "surface": "#18181b",
  "surface-muted": "#27272a",
  "border": "#3f3f46",
  "border-strong": "#71717b",
  "input": "#1e1e24",
  "text": "#f4f4f5",
  "text-soft": "#d4d4d8",
  "text-muted": "#9f9fa9",
  "text-faint": "#71717b",
  "text-subtle": "#9f9fa9",
  "surface-hover": "rgba(39, 39, 42, 0.5)",
  "focus": "#51a2ff",
  "accent": "#2b7fff",
  "error": "#ff6467",
  "success": "#006045",
  "on-success": "#ffffff",
  "modal-header-bg": "rgba(0, 0, 0, 0)",
  "modal-header-text": "#f4f4f5"
};
var COLOR_ALIASES = {
  "modal-header-text": "text"
};
var SHAPE = {
  // The Sheet's top corners, in points.
  "radius-modal": 16
};
var PALETTE = {
  neutral: {
    50: "#fafafa",
    100: "#f4f4f5",
    200: "#e4e4e7",
    300: "#d4d4d8",
    400: "#9f9fa9",
    500: "#71717b",
    600: "#52525c",
    700: "#3f3f46",
    800: "#27272a",
    900: "#18181b",
    950: "#09090b"
  },
  accent: {
    50: "#f5f3ff",
    100: "#ede9fe",
    200: "#ddd6ff",
    300: "#c4b4ff",
    400: "#a684ff",
    500: "#8e51ff",
    600: "#7f22fe",
    700: "#7008e7",
    800: "#5d0ec0",
    900: "#4d179a",
    950: "#2f0d68"
  },
  info: {
    50: "#eff6ff",
    100: "#dbeafe",
    200: "#bedbff",
    300: "#8ec5ff",
    400: "#51a2ff",
    500: "#2b7fff",
    600: "#155dfc",
    700: "#1447e6",
    800: "#193cb8",
    900: "#1c398e",
    950: "#162456"
  },
  success: {
    50: "#ecfdf5",
    100: "#d0fae5",
    200: "#a4f4cf",
    300: "#5ee9b5",
    400: "#00d492",
    500: "#00bc7d",
    600: "#009966",
    700: "#007a55",
    800: "#006045",
    900: "#004f3b",
    950: "#002c22"
  },
  warning: {
    50: "#fffbeb",
    100: "#fef3c6",
    200: "#fee685",
    300: "#ffd230",
    400: "#ffb900",
    500: "#fe9a00",
    600: "#e17100",
    700: "#bb4d00",
    800: "#973c00",
    900: "#7b3306",
    950: "#461901"
  },
  danger: {
    50: "#fef2f2",
    100: "#ffe2e2",
    200: "#ffc9c9",
    300: "#ffa2a2",
    400: "#ff6467",
    500: "#fb2c36",
    600: "#e7000b",
    700: "#c10007",
    800: "#9f0712",
    900: "#82181a",
    950: "#460809"
  }
};

// src/theme/theme.ts
function given(values) {
  return Object.fromEntries(Object.entries(values ?? {}).filter(([, value]) => value !== void 0));
}
function buildTheme(mode, tokens = {}) {
  const own = given(tokens[mode]);
  const colors = { ...mode === "dark" ? DARK_COLORS : LIGHT_COLORS, ...own };
  for (const [role, source] of Object.entries(COLOR_ALIASES)) {
    if (own[role] === void 0) colors[role] = colors[source];
  }
  const palette = Object.fromEntries(
    Object.keys(PALETTE).map((scale) => [scale, { ...PALETTE[scale], ...given(tokens.palette?.[scale]) }])
  );
  return {
    mode,
    colors,
    palette,
    shape: { ...SHAPE, ...given(tokens.shape) },
    overridden: new Set(Object.keys(own))
  };
}
function textColor({ mode, colors, palette, overridden }, color, onMuted = false) {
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
      return dark ? palette.success[400] : palette.success[700];
  }
}
var ThemeContext = react.createContext(null);
var SYSTEM = { light: buildTheme("light"), dark: buildTheme("dark") };
var OnMutedContext = react.createContext(false);
function ThemeProvider({ mode = "system", tokens, children }) {
  const phone = reactNative.useColorScheme();
  const resolved = mode === "system" ? phone === "dark" ? "dark" : "light" : mode;
  const theme = react.useMemo(() => buildTheme(resolved, tokens), [resolved, tokens]);
  return /* @__PURE__ */ jsxRuntime.jsx(ThemeContext.Provider, { value: theme, children });
}
function useTheme() {
  const theme = react.useContext(ThemeContext);
  const phone = reactNative.useColorScheme();
  return theme ?? SYSTEM[phone === "dark" ? "dark" : "light"];
}
function useTextColor(color) {
  return textColor(useTheme(), color, react.useContext(OnMutedContext));
}
var TEXT_SIZE = {
  xs: { fontSize: 12, lineHeight: 16 },
  sm: { fontSize: 14, lineHeight: 20 },
  md: { fontSize: 16, lineHeight: 24 },
  lg: { fontSize: 18, lineHeight: 28 },
  xl: { fontSize: 20, lineHeight: 28 }
};
var TEXT_WEIGHT = {
  normal: "400",
  medium: "500",
  semibold: "600",
  bold: "700"
};
function Text({ size = "md", weight = "normal", color = "default", style, ...props }) {
  const tint = useTextColor(color);
  return /* @__PURE__ */ jsxRuntime.jsx(reactNative.Text, { ...props, style: [TEXT_SIZE[size], { fontWeight: TEXT_WEIGHT[weight], color: tint }, style] });
}

// src/components/icons.ts
var lucide = /* @__PURE__ */ new Map();
var sets = /* @__PURE__ */ new Map([["lucide", { resolve: (name) => lucide.get(kebabToPascal(name)) ?? null }]]);
var addenda = [];
var defaultSet = "lucide";
var version = 0;
var listeners = /* @__PURE__ */ new Set();
function changed() {
  version += 1;
  for (const listener of listeners) listener();
}
function subscribeIcons(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
var iconsVersion = () => version;
function kebabToPascal(name) {
  return name.split("-").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join("");
}
function registerIcons(icons) {
  for (const [name, icon] of Object.entries(icons)) lucide.set(name, icon);
  changed();
}
function registerIconSet(name, set) {
  sets.set(name, set);
  changed();
}
function registerIconAddendum(set) {
  if (!addenda.includes(set)) addenda.push(set);
  changed();
}
function configureIcons(options) {
  if (options.defaultSet) defaultSet = options.defaultSet;
  changed();
}
function resolveIcon(name, iconSet = defaultSet) {
  const own = sets.get(iconSet)?.resolve(name);
  if (own) return own;
  for (const set of addenda) {
    const hit = set.resolve(name);
    if (hit) return hit;
  }
  return null;
}
var ICON_SIZE = { xs: 12, sm: 16, md: 20, lg: 24, xl: 32 };
var reported = /* @__PURE__ */ new Set();
function Icon({ name, size = "md", iconSet, color, accessibilityLabel, children, style, testID }) {
  const theme = useTheme();
  react.useSyncExternalStore(subscribeIcons, iconsVersion, iconsVersion);
  const Found = name && !children ? resolveIcon(name, iconSet) : null;
  const missing = name && !children && !Found ? name : null;
  react.useEffect(() => {
    if (!missing || typeof __DEV__ === "undefined" || !__DEV__ || reported.has(missing)) return;
    reported.add(missing);
    console.warn(
      `react-native-fancy: no icon is registered as "${missing}". For a Lucide icon: import it from "lucide-react-native/icons/${missing}" and pass it to registerIcons().`
    );
  }, [missing]);
  const points = ICON_SIZE[size];
  const spoken = accessibilityLabel ? { accessible: true, role: "img", accessibilityLabel } : { accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" };
  return /* @__PURE__ */ jsxRuntime.jsx(
    reactNative.View,
    {
      ...spoken,
      testID,
      style: [{ width: points, height: points, flexShrink: 0, alignItems: "center", justifyContent: "center" }, style],
      children: children ?? (Found ? /* @__PURE__ */ jsxRuntime.jsx(Found, { size: points, color: color ?? theme.colors.text }) : null)
    }
  );
}
var TOUCH = 44;
function partId(testID, part) {
  return testID === void 0 ? void 0 : `${testID}-${part}`;
}
function textOr(children, props) {
  const parts = react.Children.toArray(children);
  const words = parts.length > 0 && parts.every((c) => typeof c === "string" || typeof c === "number");
  return words ? /* @__PURE__ */ jsxRuntime.jsx(Text, { ...props, children: parts.join("") }) : children;
}
var CLEAR = "transparent";
function solid(fill, edge, text) {
  return { fill, pressed: edge, border: edge, text, icon: text };
}
function ghost(theme, scale, filled = false) {
  const { [scale]: p } = theme.palette;
  const dark = theme.mode === "dark";
  const text = dark ? p[300] : p[700];
  const rest = dark ? p[950] : p[50];
  return { fill: filled ? rest : CLEAR, pressed: filled ? dark ? p[900] : p[100] : rest, border: CLEAR, text, icon: text };
}
function lookOf(theme, { variant, color, active, checked, warn }) {
  const { colors, palette, overridden } = theme;
  const dark = theme.mode === "dark";
  if (variant === "ghost") {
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
    return dark ? { fill: p[950], pressed: p[900], border: p[700], text: p[300], icon: p[400] } : { fill: p[50], pressed: p[100], border: p[200], text: p[800], icon: p[600] };
  }
  return {
    fill: dark ? colors["surface-muted"] : colors.surface,
    pressed: dark ? palette.neutral[700] : colors["surface-hover"],
    border: colors.border,
    text: colors["text-soft"],
    icon: colors["text-muted"]
  };
}
var PADDING = { xs: 8, sm: 10, md: 14, lg: 18, xl: 22 };
var HEIGHT = { xs: TOUCH, sm: TOUCH, md: TOUCH, lg: 48, xl: 56 };
var LABEL = { xs: "xs", sm: "sm", md: "md", lg: "md", xl: "lg" };
var ICON = { xs: "xs", sm: "sm", md: "sm", lg: "md", xl: "lg" };
function Button(props) {
  const {
    children,
    variant = "default",
    color,
    size = "md",
    active,
    checked,
    warn,
    icon,
    iconTrailing,
    loading = false,
    disabled = false,
    accessibilityState,
    style,
    testID,
    ref,
    ...rest
  } = props;
  const look = lookOf(useTheme(), props);
  const off = disabled || loading;
  const circle = variant === "circle";
  return /* @__PURE__ */ jsxRuntime.jsxs(
    reactNative.Pressable,
    {
      accessibilityRole: "button",
      ...rest,
      ref,
      testID,
      disabled: off,
      accessibilityState: {
        ...accessibilityState,
        ...off ? { disabled: true } : null,
        ...loading ? { busy: true } : null,
        ...active !== void 0 || checked !== void 0 ? { selected: Boolean(active || checked) } : null
      },
      style: ({ pressed }) => [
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
          backgroundColor: pressed ? look.pressed : look.fill
        },
        off && { opacity: 0.5 },
        style
      ],
      children: [
        loading ? /* @__PURE__ */ jsxRuntime.jsx(reactNative.ActivityIndicator, { size: "small", color: look.icon, testID: partId(testID, "spinner") }) : icon ? /* @__PURE__ */ jsxRuntime.jsx(Icon, { name: icon, size: ICON[size], color: look.icon, testID: partId(testID, "icon") }) : null,
        textOr(children, {
          size: LABEL[size],
          weight: "medium",
          testID: partId(testID, "label"),
          style: { color: look.text, textAlign: "center", flexShrink: 1 }
        }),
        iconTrailing ? /* @__PURE__ */ jsxRuntime.jsx(Icon, { name: iconTrailing, size: ICON[size], color: look.icon, testID: partId(testID, "icon-trailing") }) : null
      ]
    }
  );
}
var PADDING2 = { xs: 8, sm: 10, md: 12, lg: 16, xl: 20 };
var RADIUS = { xs: 4, sm: 6, md: 8, lg: 8, xl: 12 };
var LABEL2 = { xs: "xs", sm: "xs", md: "sm", lg: "sm", xl: "md" };
var FIELD_TEXT = { xs: "sm", sm: "sm", md: "md", lg: "md", xl: "lg" };
function TextField({
  value,
  onChange,
  onValueChange,
  size = "md",
  label,
  labelHidden,
  description,
  error,
  invalid = false,
  required = false,
  disabled = false,
  requiredLabel = "required",
  invalidLabel = "invalid",
  leading,
  trailing,
  multiline = false,
  accessibilityLabel,
  accessibilityHint,
  accessibilityState,
  onFocus,
  onBlur,
  style,
  inputStyle,
  testID,
  ref,
  ...rest
}) {
  const theme = useTheme();
  const { colors, palette } = theme;
  const danger = useTextColor("danger");
  const [focused, setFocused] = react.useState(false);
  const bad = invalid || Boolean(error);
  const name = accessibilityLabel ?? label;
  const lastError = react.useRef(error);
  react.useEffect(() => {
    if (error && error !== lastError.current && reactNative.Platform.OS === "ios") {
      reactNative.AccessibilityInfo.announceForAccessibility(name ? `${name}: ${error}` : error);
    }
    lastError.current = error;
  }, [error, name]);
  const spoken = [name, required && requiredLabel, bad && invalidLabel].filter(Boolean).join(", ") || void 0;
  const hint = [accessibilityHint, error ?? description].filter(Boolean).join(". ") || void 0;
  const drawnOnly = { accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" };
  const type = TEXT_SIZE[FIELD_TEXT[size]];
  return /* @__PURE__ */ jsxRuntime.jsxs(reactNative.View, { style: [{ gap: 8 }, style], testID: partId(testID, "field"), children: [
    label && !labelHidden ? /* @__PURE__ */ jsxRuntime.jsxs(
      Text,
      {
        ...drawnOnly,
        size: LABEL2[size],
        weight: "medium",
        testID: partId(testID, "label"),
        style: { color: theme.mode === "dark" ? colors.text : colors["text-soft"] },
        children: [
          label,
          required ? /* @__PURE__ */ jsxRuntime.jsx(Text, { size: LABEL2[size], style: { color: danger }, children: " *" }) : null
        ]
      }
    ) : null,
    /* @__PURE__ */ jsxRuntime.jsxs(
      reactNative.View,
      {
        testID: partId(testID, "control"),
        style: [
          {
            flexDirection: "row",
            alignItems: multiline ? "flex-start" : "center",
            gap: 8,
            // The field inside the border takes the touch, so the border comes on top.
            minHeight: size === "xl" ? 56 : size === "lg" ? 48 : TOUCH + 2,
            paddingHorizontal: PADDING2[size],
            borderWidth: 1,
            borderRadius: RADIUS[size],
            borderColor: bad ? palette.danger[500] : focused ? colors.focus : colors["border-strong"],
            backgroundColor: colors.input
          },
          disabled && { opacity: 0.5 }
        ],
        children: [
          leading != null ? /* @__PURE__ */ jsxRuntime.jsx(reactNative.View, { testID: partId(testID, "leading"), children: textOr(leading, { size: FIELD_TEXT[size], color: "muted" }) }) : null,
          /* @__PURE__ */ jsxRuntime.jsx(
            reactNative.TextInput,
            {
              placeholderTextColor: colors["text-muted"],
              selectionColor: colors.accent,
              keyboardAppearance: theme.mode,
              ...rest,
              ref,
              testID,
              value,
              multiline,
              editable: !disabled,
              onChangeText: (next) => {
                onChange?.(next);
                onValueChange?.(next);
              },
              onFocus: (event) => {
                setFocused(true);
                onFocus?.(event);
              },
              onBlur: (event) => {
                setFocused(false);
                onBlur?.(event);
              },
              accessibilityLabel: spoken,
              accessibilityHint: hint,
              accessibilityState: { ...accessibilityState, ...disabled ? { disabled: true } : null },
              style: [
                // A single line has no lineHeight: Android cuts tall letters with one.
                multiline ? type : { fontSize: type.fontSize },
                {
                  flex: 1,
                  // The whole height of the box takes the touch, not just the line of text.
                  alignSelf: "stretch",
                  paddingVertical: 10,
                  paddingHorizontal: 0,
                  textAlignVertical: multiline ? "top" : "center",
                  color: colors.text
                },
                inputStyle
              ]
            }
          ),
          trailing != null ? /* @__PURE__ */ jsxRuntime.jsx(reactNative.View, { testID: partId(testID, "trailing"), children: textOr(trailing, { size: FIELD_TEXT[size], color: "muted" }) }) : null
        ]
      }
    ),
    error ? /* @__PURE__ */ jsxRuntime.jsx(Text, { size: "sm", color: "danger", role: "alert", accessibilityLiveRegion: "assertive", testID: partId(testID, "error"), children: error }) : description ? /* @__PURE__ */ jsxRuntime.jsx(Text, { ...drawnOnly, size: "sm", color: "muted", testID: partId(testID, "description"), children: description }) : null
  ] });
}
var PLAIN = { autoCapitalize: "none", autoCorrect: false };
var TYPES = {
  text: {},
  email: { ...PLAIN, keyboardType: "email-address", autoComplete: "email" },
  password: { ...PLAIN, autoComplete: "current-password" },
  number: { keyboardType: "decimal-pad" },
  tel: { keyboardType: "phone-pad", autoComplete: "tel" },
  url: { ...PLAIN, keyboardType: "url", autoComplete: "url" },
  search: { returnKeyType: "search" }
};
function Input({ type = "text", ...props }) {
  return /* @__PURE__ */ jsxRuntime.jsx(TextField, { secureTextEntry: type === "password", ...TYPES[type], ...props });
}
function Textarea({ minRows = 3, maxRows, autoResize = true, inputStyle, ...props }) {
  const { fontScale } = reactNative.useWindowDimensions();
  const height = (rows) => rows * TEXT_SIZE[FIELD_TEXT[props.size ?? "md"]].lineHeight * fontScale + 20;
  const most = autoResize ? maxRows : minRows;
  return /* @__PURE__ */ jsxRuntime.jsx(
    TextField,
    {
      ...props,
      multiline: true,
      inputStyle: [{ minHeight: height(minRows), maxHeight: most === void 0 ? void 0 : height(most) }, inputStyle]
    }
  );
}
var PADDING3 = {
  none: { paddingHorizontal: 0, paddingVertical: 0 },
  xs: { paddingHorizontal: 8, paddingVertical: 6 },
  sm: { paddingHorizontal: 12, paddingVertical: 8 },
  md: { paddingHorizontal: 16, paddingVertical: 12 },
  lg: { paddingHorizontal: 24, paddingVertical: 16 }
};
var RADIUS2 = { xs: 4, sm: 6, md: 8, lg: 12 };
var CardContext = react.createContext({ padding: "none", sections: "plain" });
function CardRoot({
  children,
  variant = "outlined",
  size = "md",
  padding = size,
  sections = "divided",
  onPress,
  disabled = false,
  accessibilityLabel,
  accessibilityHint,
  style,
  testID,
  ref
}) {
  const { mode, colors, palette } = useTheme();
  const looks = {
    outlined: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    elevated: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: palette.neutral[mode === "dark" ? 800 : 100],
      boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)"
    },
    flat: { backgroundColor: colors["surface-hover"] },
    muted: { backgroundColor: colors["surface-muted"] }
  };
  const frame = { borderRadius: RADIUS2[size], ...looks[variant] };
  const content = /* @__PURE__ */ jsxRuntime.jsx(OnMutedContext.Provider, { value: variant === "muted", children: /* @__PURE__ */ jsxRuntime.jsx(CardContext.Provider, { value: { padding, sections, testID }, children: react.Children.toArray(children).map(
    (child, i) => react.isValidElement(child) && PARTS.has(child.type) ? child : (
      // The padding is on this box, so a part inside a component of yours must not add it again.
      /* @__PURE__ */ jsxRuntime.jsx(CardContext.Provider, { value: { padding: "none", sections, testID }, children: /* @__PURE__ */ jsxRuntime.jsx(reactNative.View, { style: PADDING3[padding], children: textOr(child) }) }, react.isValidElement(child) ? child.key : i)
    )
  ) }) });
  if (!onPress) return /* @__PURE__ */ jsxRuntime.jsx(reactNative.View, { ref, testID, style: [frame, style], children: content });
  return /* @__PURE__ */ jsxRuntime.jsx(
    reactNative.Pressable,
    {
      ref,
      testID,
      onPress,
      disabled,
      accessibilityRole: "button",
      accessibilityLabel,
      accessibilityHint,
      accessibilityState: disabled ? { disabled: true } : void 0,
      style: ({ pressed }) => [frame, { minHeight: 44 }, pressed && { opacity: 0.8 }, disabled && { opacity: 0.5 }, style],
      children: content
    }
  );
}
function Section({ edge, heading, description, actions, children, style, testID }) {
  const { colors } = useTheme();
  const card = react.useContext(CardContext);
  const id = testID ?? partId(card.testID, edge);
  const titled = heading != null || description != null;
  const rule = edge === "header" ? { borderBottomWidth: 1 } : { borderTopWidth: 1 };
  return /* @__PURE__ */ jsxRuntime.jsx(
    reactNative.View,
    {
      testID: id,
      style: [
        PADDING3[card.padding],
        card.sections === "divided" && { ...rule, borderColor: colors.border },
        card.sections === "banded" && { backgroundColor: colors["surface-hover"] },
        style
      ],
      children: children != null ? textOr(children) : /* @__PURE__ */ jsxRuntime.jsxs(reactNative.View, { style: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12, justifyContent: titled ? "space-between" : "flex-end" }, children: [
        titled ? /* @__PURE__ */ jsxRuntime.jsxs(reactNative.View, { style: { flexShrink: 1 }, children: [
          textOr(heading, { weight: "semibold", role: "heading", testID: partId(id, "heading") }),
          textOr(description, { size: "sm", color: "muted", testID: partId(id, "description") })
        ] }) : null,
        actions != null ? /* @__PURE__ */ jsxRuntime.jsx(reactNative.View, { testID: partId(id, "actions"), style: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 }, children: actions }) : null
      ] })
    }
  );
}
function CardHeader(props) {
  return /* @__PURE__ */ jsxRuntime.jsx(Section, { ...props, edge: "header" });
}
function CardFooter(props) {
  return /* @__PURE__ */ jsxRuntime.jsx(Section, { ...props, edge: "footer" });
}
function CardBody({ children, style, testID }) {
  const card = react.useContext(CardContext);
  return /* @__PURE__ */ jsxRuntime.jsx(reactNative.View, { testID: testID ?? partId(card.testID, "body"), style: [PADDING3[card.padding], style], children: textOr(children) });
}
var PARTS = /* @__PURE__ */ new Set([CardHeader, CardBody, CardFooter]);
var Card = Object.assign(CardRoot, { Header: CardHeader, Body: CardBody, Footer: CardFooter });
function List({
  items,
  renderRow,
  value,
  onChange,
  onItemPress,
  loading = false,
  loadingLabel = "Loading",
  emptyLabel = "Nothing here yet",
  empty,
  refreshing = false,
  onRefresh,
  header,
  footer,
  testID,
  ref,
  ...rest
}) {
  const { colors } = useTheme();
  const pressable = Boolean(onChange || onItemPress);
  const spinner = /* @__PURE__ */ jsxRuntime.jsxs(
    reactNative.View,
    {
      accessible: true,
      accessibilityRole: "progressbar",
      accessibilityState: { busy: true },
      accessibilityLabel: loadingLabel,
      accessibilityLiveRegion: "polite",
      testID: partId(testID, "loading"),
      style: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, padding: 16 },
      children: [
        /* @__PURE__ */ jsxRuntime.jsx(reactNative.ActivityIndicator, { color: colors["text-muted"] }),
        /* @__PURE__ */ jsxRuntime.jsx(Text, { size: "sm", color: "muted", style: { flexShrink: 1 }, children: loadingLabel })
      ]
    }
  );
  const row = (item, index) => {
    const selected = onChange ? item.id === value : void 0;
    const base = {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      minHeight: TOUCH,
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: colors.border
    };
    const content = renderRow ? renderRow(item, index) : /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
      item.icon ? /* @__PURE__ */ jsxRuntime.jsx(Icon, { name: item.icon, color: colors["text-muted"] }) : null,
      /* @__PURE__ */ jsxRuntime.jsxs(reactNative.View, { style: { flex: 1 }, children: [
        /* @__PURE__ */ jsxRuntime.jsx(Text, { weight: selected ? "semibold" : "normal", children: item.title }),
        item.meta ? /* @__PURE__ */ jsxRuntime.jsx(Text, { size: "sm", color: "muted", children: item.meta }) : null
      ] }),
      item.value ? /* @__PURE__ */ jsxRuntime.jsx(Text, { size: "sm", color: "muted", style: { flexShrink: 1, textAlign: "right" }, children: item.value }) : null
    ] });
    const handle = partId(testID, `item-${item.id}`);
    if (!pressable) {
      return /* @__PURE__ */ jsxRuntime.jsx(reactNative.View, { testID: handle, accessible: !renderRow, accessibilityLabel: item.accessibilityLabel, style: [base, item.disabled && { opacity: 0.5 }], children: content });
    }
    return /* @__PURE__ */ jsxRuntime.jsx(OnMutedContext.Provider, { value: selected === true, children: /* @__PURE__ */ jsxRuntime.jsx(
      reactNative.Pressable,
      {
        testID: handle,
        accessibilityRole: "button",
        accessibilityLabel: item.accessibilityLabel,
        accessibilityState: {
          ...selected === void 0 ? null : { selected },
          ...item.disabled ? { disabled: true } : null
        },
        disabled: item.disabled,
        onPress: () => {
          onChange?.(item.id);
          onItemPress?.(item);
        },
        style: ({ pressed }) => [
          base,
          selected ? { backgroundColor: colors["surface-muted"] } : pressed && { backgroundColor: colors["surface-hover"] },
          item.disabled && { opacity: 0.5 }
        ],
        children: content
      }
    ) });
  };
  return /* @__PURE__ */ jsxRuntime.jsx(
    reactNative.FlatList,
    {
      accessibilityRole: "list",
      ...rest,
      ref,
      testID,
      data: items,
      keyExtractor: (item) => item.id,
      renderItem: ({ item, index }) => row(item, index),
      ListHeaderComponent: header ?? void 0,
      ListEmptyComponent: loading ? spinner : /* @__PURE__ */ jsxRuntime.jsx(reactNative.View, { testID: partId(testID, "empty"), style: { padding: 24, alignItems: "center" }, children: textOr(empty ?? emptyLabel, { color: "muted", style: { textAlign: "center" } }) }),
      ListFooterComponent: /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
        loading && items.length > 0 ? spinner : null,
        footer
      ] }),
      refreshControl: onRefresh ? /* @__PURE__ */ jsxRuntime.jsx(reactNative.RefreshControl, { refreshing, onRefresh, tintColor: colors["text-muted"], colors: [colors["text-muted"]] }) : void 0
    }
  );
}
var SheetContext = react.createContext(null);
var InBodyContext = react.createContext(false);
function useSheet() {
  const sheet = react.useContext(SheetContext);
  if (!sheet) throw new Error("Sheet.Header, Sheet.Body and Sheet.Footer must be inside a <Sheet>.");
  return sheet;
}
var LEAST_HEIGHT = {
  auto: void 0,
  sm: "25%",
  md: "50%",
  lg: "75%",
  xl: "90%",
  full: "100%"
};
var SWIPE = { distance: 100, speed: 0.8 };
function useReduceMotion() {
  const [reduce, setReduce] = react.useState(true);
  react.useEffect(() => {
    let live = true;
    void reactNative.AccessibilityInfo.isReduceMotionEnabled().then((on) => {
      if (live) setReduce(on);
    });
    const subscription = reactNative.AccessibilityInfo.addEventListener("reduceMotionChanged", setReduce);
    return () => {
      live = false;
      subscription.remove();
    };
  }, []);
  return reduce;
}
function useKeyboard() {
  const [up, setUp] = react.useState(false);
  react.useEffect(() => {
    const [show, hide] = reactNative.Platform.OS === "ios" ? ["keyboardWillShow", "keyboardWillHide"] : ["keyboardDidShow", "keyboardDidHide"];
    const subscriptions = [reactNative.Keyboard.addListener(show, () => setUp(true)), reactNative.Keyboard.addListener(hide, () => setUp(false))];
    return () => subscriptions.forEach((s) => s.remove());
  }, []);
  return up;
}
function SheetRoot({
  children,
  open,
  onOpenChange,
  size = "auto",
  dismissOnBackdrop = true,
  dismissOnSwipe = true,
  insets,
  accessibilityLabel,
  style,
  testID
}) {
  const { colors, shape } = useTheme();
  const { height } = reactNative.useWindowDimensions();
  const reduceMotion = useReduceMotion();
  const keyboard = useKeyboard();
  const titleId = react.useId();
  const [drawn, setDrawn] = react.useState(open);
  if (open && !drawn) setDrawn(true);
  const [progress] = react.useState(() => new reactNative.Animated.Value(0));
  const [drag] = react.useState(() => new reactNative.Animated.Value(0));
  react.useEffect(() => {
    if (!drawn) return;
    if (reduceMotion) {
      progress.setValue(open ? 1 : 0);
      if (!open) setDrawn(false);
      return;
    }
    if (open) drag.setValue(0);
    const slide = reactNative.Animated.timing(progress, { toValue: open ? 1 : 0, duration: open ? 250 : 200, useNativeDriver: true });
    slide.start(({ finished }) => {
      if (finished && !open) setDrawn(false);
    });
    return () => slide.stop();
  }, [open, drawn, reduceMotion, progress, drag]);
  const latest = react.useRef({ onOpenChange, reduceMotion });
  react.useEffect(() => {
    latest.current = { onOpenChange, reduceMotion };
  });
  const [close] = react.useState(() => () => latest.current.onOpenChange(false));
  const swipe = react.useMemo(() => {
    if (!dismissOnSwipe) return void 0;
    const settle = () => {
      if (latest.current.reduceMotion) drag.setValue(0);
      else reactNative.Animated.timing(drag, { toValue: 0, duration: 150, useNativeDriver: true }).start();
    };
    let asked = 0;
    let before = 0;
    return reactNative.PanResponder.create({
      // At once, not when it moves: Modal takes a touch that nobody took, and then does not ask here.
      onStartShouldSetPanResponder: () => {
        asked = 0;
        return true;
      },
      // From the close button only with a clear downward move, so a press on it stays a press.
      onMoveShouldSetPanResponder: (_, g) => {
        asked = g.dy;
        return g.dy > 6 && g.dy > Math.abs(g.dx);
      },
      onPanResponderGrant: () => {
        before = asked;
      },
      onPanResponderMove: (_, g) => drag.setValue(Math.max(0, before + g.dy)),
      onPanResponderRelease: (_, g) => {
        settle();
        const dy = before + g.dy;
        if (dy > 0 && (dy > SWIPE.distance || g.vy > SWIPE.speed)) close();
      },
      onPanResponderTerminate: settle
    }).panHandlers;
  }, [dismissOnSwipe, drag, close]);
  const context = react.useMemo(() => ({ close, swipe, titleId, testID }), [close, swipe, titleId, testID]);
  if (!drawn) return null;
  const parts = react.Children.toArray(children);
  const is = (part) => (child) => react.isValidElement(child) && child.type === part;
  const loose = parts.filter((c) => !is(SheetHeader)(c) && !is(SheetFooter)(c));
  const composed = loose.length === 0 || loose.some(is(SheetBody));
  const translateY = reactNative.Animated.add(progress.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }), drag);
  return /* @__PURE__ */ jsxRuntime.jsxs(
    reactNative.Modal,
    {
      visible: true,
      transparent: true,
      animationType: "none",
      statusBarTranslucent: true,
      navigationBarTranslucent: true,
      supportedOrientations: ["portrait", "portrait-upside-down", "landscape", "landscape-left", "landscape-right"],
      onRequestClose: close,
      testID: partId(testID, "modal"),
      children: [
        /* @__PURE__ */ jsxRuntime.jsx(reactNative.Animated.View, { style: [reactNative.StyleSheet.absoluteFill, { backgroundColor: "rgba(0, 0, 0, 0.4)", opacity: progress }], children: /* @__PURE__ */ jsxRuntime.jsx(
          reactNative.Pressable,
          {
            accessible: false,
            accessibilityElementsHidden: true,
            importantForAccessibility: "no-hide-descendants",
            testID: partId(testID, "backdrop"),
            onPress: dismissOnBackdrop ? close : void 0,
            style: reactNative.StyleSheet.absoluteFill
          }
        ) }),
        /* @__PURE__ */ jsxRuntime.jsx(
          reactNative.KeyboardAvoidingView,
          {
            behavior: "padding",
            pointerEvents: open ? "box-none" : "none",
            testID: partId(testID, "frame"),
            style: { flex: 1 },
            children: /* @__PURE__ */ jsxRuntime.jsx(reactNative.View, { pointerEvents: "box-none", style: { flex: 1, justifyContent: "flex-end", paddingTop: insets?.top ?? 0 }, children: /* @__PURE__ */ jsxRuntime.jsx(
              reactNative.Animated.View,
              {
                role: "dialog",
                accessibilityViewIsModal: true,
                accessibilityLabel,
                accessibilityLabelledBy: accessibilityLabel ? void 0 : titleId,
                onAccessibilityEscape: close,
                testID,
                style: [
                  {
                    minHeight: LEAST_HEIGHT[size],
                    maxHeight: size === "full" ? "100%" : "90%",
                    paddingBottom: keyboard ? 0 : insets?.bottom ?? 0,
                    borderTopStartRadius: shape["radius-modal"],
                    borderTopEndRadius: shape["radius-modal"],
                    overflow: "hidden",
                    backgroundColor: colors.surface
                  },
                  style,
                  { transform: [{ translateY }] }
                ],
                children: /* @__PURE__ */ jsxRuntime.jsxs(SheetContext.Provider, { value: context, children: [
                  swipe ? /* @__PURE__ */ jsxRuntime.jsx(
                    reactNative.View,
                    {
                      ...swipe,
                      accessibilityElementsHidden: true,
                      importantForAccessibility: "no-hide-descendants",
                      testID: partId(testID, "handle"),
                      style: { alignItems: "center", paddingVertical: 10 },
                      children: /* @__PURE__ */ jsxRuntime.jsx(reactNative.View, { style: { width: 36, height: 4, borderRadius: 2, backgroundColor: colors["border-strong"] } })
                    }
                  ) : null,
                  composed ? parts : /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                    parts.filter(is(SheetHeader)),
                    /* @__PURE__ */ jsxRuntime.jsx(SheetBody, { children: loose }),
                    parts.filter(is(SheetFooter))
                  ] })
                ] })
              }
            ) })
          }
        )
      ]
    }
  );
}
function SheetHeader({ children, closable = true, closeLabel = "Close", style }) {
  const { colors } = useTheme();
  const { close, swipe, titleId, testID } = useSheet();
  return /* @__PURE__ */ jsxRuntime.jsxs(
    reactNative.View,
    {
      ...swipe,
      testID: partId(testID, "header"),
      style: [
        {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          minHeight: TOUCH,
          paddingStart: 16,
          paddingEnd: closable ? 4 : 16,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          backgroundColor: colors["modal-header-bg"]
        },
        style
      ],
      children: [
        /* @__PURE__ */ jsxRuntime.jsx(reactNative.View, { nativeID: titleId, style: { flex: 1, paddingVertical: 8 }, children: textOr(children, {
          weight: "semibold",
          role: "heading",
          testID: partId(testID, "title"),
          style: { color: colors["modal-header-text"] }
        }) }),
        closable ? /* @__PURE__ */ jsxRuntime.jsx(
          reactNative.Pressable,
          {
            onPress: close,
            accessibilityRole: "button",
            accessibilityLabel: closeLabel,
            testID: partId(testID, "close"),
            style: ({ pressed }) => ({
              minWidth: TOUCH,
              minHeight: TOUCH,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 8,
              backgroundColor: pressed ? colors["surface-muted"] : "transparent"
            }),
            children: /* @__PURE__ */ jsxRuntime.jsx(Svg__default.default, { width: 20, height: 20, viewBox: "0 0 24 24", stroke: colors["text-muted"], strokeWidth: 2, strokeLinecap: "round", children: /* @__PURE__ */ jsxRuntime.jsx(Svg.Path, { d: "M6 6L18 18M18 6L6 18" }) })
          }
        ) : null
      ]
    }
  );
}
function SheetBody({ children, scroll = true, style }) {
  const testID = partId(useSheet().testID, "body");
  const nested = react.useContext(InBodyContext);
  const content = /* @__PURE__ */ jsxRuntime.jsx(InBodyContext.Provider, { value: true, children: textOr(children) });
  if (nested) return /* @__PURE__ */ jsxRuntime.jsx(reactNative.View, { style, children: content });
  if (!scroll) return /* @__PURE__ */ jsxRuntime.jsx(reactNative.View, { testID, style: [{ flexGrow: 1, flexShrink: 1 }, style], children: content });
  return /* @__PURE__ */ jsxRuntime.jsx(
    reactNative.ScrollView,
    {
      testID,
      keyboardShouldPersistTaps: "handled",
      style: { flexGrow: 1, flexShrink: 1 },
      contentContainerStyle: [{ paddingHorizontal: 16, paddingVertical: 12 }, style],
      children: content
    }
  );
}
function SheetFooter({ children, style }) {
  const { colors } = useTheme();
  const { testID } = useSheet();
  return /* @__PURE__ */ jsxRuntime.jsx(
    reactNative.View,
    {
      testID: partId(testID, "footer"),
      style: [
        {
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "flex-end",
          gap: 8,
          paddingHorizontal: 16,
          paddingVertical: 12,
          borderTopWidth: 1,
          borderTopColor: colors.border
        },
        style
      ],
      children: textOr(children)
    }
  );
}
var Sheet = Object.assign(SheetRoot, { Header: SheetHeader, Body: SheetBody, Footer: SheetFooter });

exports.Button = Button;
exports.Card = Card;
exports.Icon = Icon;
exports.Input = Input;
exports.List = List;
exports.Sheet = Sheet;
exports.Text = Text;
exports.Textarea = Textarea;
exports.ThemeProvider = ThemeProvider;
exports.configureIcons = configureIcons;
exports.registerIconAddendum = registerIconAddendum;
exports.registerIconSet = registerIconSet;
exports.registerIcons = registerIcons;
exports.resolveIcon = resolveIcon;
exports.useTheme = useTheme;
//# sourceMappingURL=index.cjs.map
//# sourceMappingURL=index.cjs.map