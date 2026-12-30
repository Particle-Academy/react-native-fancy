import { useEffect, useRef, useState, type ComponentRef, type ReactNode, type Ref } from "react";
import {
  AccessibilityInfo,
  Platform,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { useTextColor, useTheme } from "../theme/ThemeProvider";
import { partId, textOr, TOUCH, type Size } from "../utils";
import { Text, TEXT_SIZE } from "./Text";

/** What `Input` and `Textarea` share. */
export interface FieldProps
  extends Omit<TextInputProps, "value" | "defaultValue" | "onChange" | "onChangeText" | "editable" | "multiline" | "style" | "ref"> {
  value: string;
  /** Gets the new text, not an event. */
  onChange?: (value: string) => void;
  /** The same call under react-fancy's name for it. */
  onValueChange?: (value: string) => void;
  size?: Size;
  label?: string;
  /** Speak the label but do not draw it. */
  labelHidden?: boolean;
  /** Help under the field. An `error` takes its place. */
  description?: string;
  /** The message under the field. Setting it also marks the field invalid. */
  error?: string;
  /** Mark the field invalid without a message. */
  invalid?: boolean;
  required?: boolean;
  disabled?: boolean;
  /** Spoken after the label of a required field. Default `"required"`. */
  requiredLabel?: string;
  /** Spoken after the label of an invalid field. Default `"invalid"`. */
  invalidLabel?: string;
  /** The box around label, field and message. */
  style?: StyleProp<ViewStyle>;
  /** The text itself. */
  inputStyle?: StyleProp<TextStyle>;
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

interface TextFieldProps extends FieldProps {
  multiline?: boolean;
  leading?: ReactNode;
  trailing?: ReactNode;
}

const PADDING: Record<Size, number> = { xs: 8, sm: 10, md: 12, lg: 16, xl: 20 };
const RADIUS: Record<Size, number> = { xs: 4, sm: 6, md: 8, lg: 8, xl: 12 };
const LABEL = { xs: "xs", sm: "xs", md: "sm", lg: "sm", xl: "md" } as const;

/** The text size inside a field. `Textarea` counts its rows with the same table. */
export const FIELD_TEXT = { xs: "sm", sm: "sm", md: "md", lg: "md", xl: "lg" } as const;

export function TextField({
  value, onChange, onValueChange, size = "md", label, labelHidden, description, error, invalid = false, required = false,
  disabled = false, requiredLabel = "required", invalidLabel = "invalid", leading, trailing, multiline = false,
  accessibilityLabel, accessibilityHint, accessibilityState, onFocus, onBlur, style, inputStyle, testID, ref, ...rest
}: TextFieldProps) {
  const theme = useTheme();
  const { colors, palette } = theme;
  const danger = useTextColor("danger");
  const [focused, setFocused] = useState(false);
  const bad = invalid || Boolean(error);
  const name = accessibilityLabel ?? label;

  // Android reads the live region below. iOS has none, so a new error is announced here.
  const lastError = useRef(error);
  useEffect(() => {
    if (error && error !== lastError.current && Platform.OS === "ios") {
      AccessibilityInfo.announceForAccessibility(name ? `${name}: ${error}` : error);
    }
    lastError.current = error;
  }, [error, name]);

  // React Native has no "invalid" or "required" state, so both are words in the spoken name.
  const spoken = [name, required && requiredLabel, bad && invalidLabel].filter(Boolean).join(", ") || undefined;
  const hint = [accessibilityHint, error ?? description].filter(Boolean).join(". ") || undefined;
  // Spoken with the field already: hidden on its own, or it would be read twice.
  const drawnOnly = { accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" } as const;
  const type = TEXT_SIZE[FIELD_TEXT[size]];

  return (
    <View style={[{ gap: 8 }, style]} testID={partId(testID, "field")}>
      {label && !labelHidden ? (
        <Text {...drawnOnly} size={LABEL[size]} weight="medium" testID={partId(testID, "label")}
          style={{ color: theme.mode === "dark" ? colors.text : colors["text-soft"] }}
        >
          {label}
          {required ? <Text size={LABEL[size]} style={{ color: danger }}>{" *"}</Text> : null}
        </Text>
      ) : null}

      <View
        testID={partId(testID, "control")}
        style={[
          {
            flexDirection: "row",
            alignItems: multiline ? "flex-start" : "center",
            gap: 8,
            // The field inside the border takes the touch, so the border comes on top.
            minHeight: size === "xl" ? 56 : size === "lg" ? 48 : TOUCH + 2,
            paddingHorizontal: PADDING[size],
            borderWidth: 1,
            borderRadius: RADIUS[size],
            borderColor: bad ? palette.danger[500] : focused ? colors.focus : colors["border-strong"],
            backgroundColor: colors.input,
          },
          disabled && { opacity: 0.5 },
        ]}
      >
        {leading != null ? (
          <View testID={partId(testID, "leading")}>{textOr(leading, { size: FIELD_TEXT[size], color: "muted" })}</View>
        ) : null}
        <TextInput
          placeholderTextColor={colors["text-muted"]}
          selectionColor={colors.accent}
          keyboardAppearance={theme.mode}
          {...rest}
          ref={ref}
          testID={testID}
          value={value}
          multiline={multiline}
          editable={!disabled}
          onChangeText={(next) => {
            onChange?.(next);
            onValueChange?.(next);
          }}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          accessibilityLabel={spoken}
          accessibilityHint={hint}
          accessibilityState={{ ...accessibilityState, ...(disabled ? { disabled: true } : null) }}
          style={[
            // A single line has no lineHeight: Android cuts tall letters with one.
            multiline ? type : { fontSize: type.fontSize },
            {
              flex: 1,
              // The whole height of the box takes the touch, not just the line of text.
              alignSelf: "stretch",
              paddingVertical: 10,
              paddingHorizontal: 0,
              textAlignVertical: multiline ? "top" : "center",
              color: colors.text,
            },
            inputStyle,
          ]}
        />
        {trailing != null ? (
          <View testID={partId(testID, "trailing")}>{textOr(trailing, { size: FIELD_TEXT[size], color: "muted" })}</View>
        ) : null}
      </View>

      {error ? (
        <Text size="sm" color="danger" role="alert" accessibilityLiveRegion="assertive" testID={partId(testID, "error")}>
          {error}
        </Text>
      ) : description ? (
        <Text {...drawnOnly} size="sm" color="muted" testID={partId(testID, "description")}>
          {description}
        </Text>
      ) : null}
    </View>
  );
}
