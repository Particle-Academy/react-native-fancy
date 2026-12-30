import { Children, createContext, isValidElement, useContext, type ComponentRef, type ReactNode, type Ref } from "react";
import { Pressable, View, type StyleProp, type ViewStyle } from "react-native";
import { OnMutedContext, useTheme } from "../theme/ThemeProvider";
import { partId, textOr } from "../utils";
import { Text } from "./Text";

export type CardVariant = "outlined" | "elevated" | "flat" | "muted";
export type CardSize = "xs" | "sm" | "md" | "lg";
export type CardPadding = "none" | CardSize;
export type CardSections = "divided" | "plain" | "banded";

export interface CardProps {
  children?: ReactNode;
  variant?: CardVariant;
  /** Scales the padding and the corner radius. */
  size?: CardSize;
  /** Padding of each direct child. Default: the step of `size`. */
  padding?: CardPadding;
  /** How header and footer are set apart. Default `"divided"`. */
  sections?: CardSections;
  /** Makes the whole card one button. Do not put other buttons inside such a card. */
  onPress?: () => void;
  /** Only with `onPress`. */
  disabled?: boolean;
  /** Only with `onPress`: spoken instead of everything in the card. */
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  ref?: Ref<ComponentRef<typeof View>>;
}

export interface CardSectionProps {
  /** The title, announced as a heading. */
  heading?: ReactNode;
  description?: ReactNode;
  /** Controls at the far end. They wrap under the title when there is no room. */
  actions?: ReactNode;
  /** Full control: replaces heading, description and actions. */
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Default: the card's testID with `-header` or `-footer`. */
  testID?: string;
}

export interface CardBodyProps {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Default: the card's testID with `-body`. */
  testID?: string;
}

const PADDING: Record<CardPadding, ViewStyle> = {
  none: { paddingHorizontal: 0, paddingVertical: 0 },
  xs: { paddingHorizontal: 8, paddingVertical: 6 },
  sm: { paddingHorizontal: 12, paddingVertical: 8 },
  md: { paddingHorizontal: 16, paddingVertical: 12 },
  lg: { paddingHorizontal: 24, paddingVertical: 16 },
};
const RADIUS: Record<CardSize, number> = { xs: 4, sm: 6, md: 8, lg: 12 };

interface CardContextValue {
  padding: CardPadding;
  sections: CardSections;
  testID?: string;
}

const CardContext = createContext<CardContextValue>({ padding: "none", sections: "plain" });

function CardRoot({
  children, variant = "outlined", size = "md", padding = size, sections = "divided", onPress, disabled = false,
  accessibilityLabel, accessibilityHint, style, testID, ref,
}: CardProps) {
  const { mode, colors, palette } = useTheme();
  const looks: Record<CardVariant, ViewStyle> = {
    outlined: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    elevated: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: palette.neutral[mode === "dark" ? 800 : 100],
      boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
    },
    flat: { backgroundColor: colors["surface-hover"] },
    muted: { backgroundColor: colors["surface-muted"] },
  };
  const frame: ViewStyle = { borderRadius: RADIUS[size], ...looks[variant] };

  const content = (
    <OnMutedContext.Provider value={variant === "muted"}>
      <CardContext.Provider value={{ padding, sections, testID }}>
        {Children.toArray(children).map((child, i) =>
          isValidElement(child) && PARTS.has(child.type) ? (
            child
          ) : (
            // The padding is on this box, so a part inside a component of yours must not add it again.
            <CardContext.Provider key={isValidElement(child) ? child.key : i} value={{ padding: "none", sections, testID }}>
              <View style={PADDING[padding]}>{textOr(child)}</View>
            </CardContext.Provider>
          ),
        )}
      </CardContext.Provider>
    </OnMutedContext.Provider>
  );

  if (!onPress) return <View ref={ref} testID={testID} style={[frame, style]}>{content}</View>;
  return (
    <Pressable
      ref={ref}
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={disabled ? { disabled: true } : undefined}
      style={({ pressed }) => [frame, { minHeight: 44 }, pressed && { opacity: 0.8 }, disabled && { opacity: 0.5 }, style]}
    >
      {content}
    </Pressable>
  );
}

function Section({ edge, heading, description, actions, children, style, testID }: CardSectionProps & { edge: "header" | "footer" }) {
  const { colors } = useTheme();
  const card = useContext(CardContext);
  const id = testID ?? partId(card.testID, edge);
  const titled = heading != null || description != null;
  const rule: ViewStyle = edge === "header" ? { borderBottomWidth: 1 } : { borderTopWidth: 1 };

  return (
    <View
      testID={id}
      style={[
        PADDING[card.padding],
        card.sections === "divided" && { ...rule, borderColor: colors.border },
        card.sections === "banded" && { backgroundColor: colors["surface-hover"] },
        style,
      ]}
    >
      {children != null ? (
        textOr(children)
      ) : (
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12, justifyContent: titled ? "space-between" : "flex-end" }}>
          {titled ? (
            <View style={{ flexShrink: 1 }}>
              {textOr(heading, { weight: "semibold", role: "heading", testID: partId(id, "heading") })}
              {textOr(description, { size: "sm", color: "muted", testID: partId(id, "description") })}
            </View>
          ) : null}
          {actions != null ? (
            <View testID={partId(id, "actions")} style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
              {actions}
            </View>
          ) : null}
        </View>
      )}
    </View>
  );
}

function CardHeader(props: CardSectionProps) {
  return <Section {...props} edge="header" />;
}

function CardFooter(props: CardSectionProps) {
  return <Section {...props} edge="footer" />;
}

function CardBody({ children, style, testID }: CardBodyProps) {
  const card = useContext(CardContext);
  return (
    <View testID={testID ?? partId(card.testID, "body")} style={[PADDING[card.padding], style]}>
      {textOr(children)}
    </View>
  );
}

const PARTS = new Set<unknown>([CardHeader, CardBody, CardFooter]);

export const Card = Object.assign(CardRoot, { Header: CardHeader, Body: CardBody, Footer: CardFooter });
