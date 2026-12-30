import { Children, createContext, isValidElement, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import {
  AccessibilityInfo,
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type DimensionValue,
  type GestureResponderHandlers,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Svg, { Path } from "react-native-svg";
import { useTheme } from "../theme/ThemeProvider";
import { partId, textOr, TOUCH } from "../utils";

export type SheetSize = "auto" | "sm" | "md" | "lg" | "xl" | "full";

export interface SheetProps {
  children?: ReactNode;
  open: boolean;
  /**
   * Called with `false` when the person asks to close: the close button, the backdrop,
   * a swipe down, the Android back button, the iOS escape gesture. The sheet stays open
   * until you change `open`.
   */
  onOpenChange: (open: boolean) => void;
  /** The least height, as a share of the screen: 25, 50, 75, 90 or 100%. Default `"auto"`: as tall as its content. */
  size?: SheetSize;
  /** A press on the backdrop asks to close. Default `true`. */
  dismissOnBackdrop?: boolean;
  /** A swipe down on the handle or the header asks to close. Default `true`. */
  dismissOnSwipe?: boolean;
  /** The phone's safe areas, for example from `useSafeAreaInsets()`. Default: none. */
  insets?: { top?: number; bottom?: number };
  /** Names the sheet when it has no `Sheet.Header`. */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export interface SheetHeaderProps {
  /** The title. */
  children?: ReactNode;
  /** Show the close button. Default `true`. */
  closable?: boolean;
  /** Spoken name of the close button. Default `"Close"`. */
  closeLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export interface SheetBodyProps {
  children?: ReactNode;
  /** `false` for content that scrolls by itself, such as a `List`. Default `true`. */
  scroll?: boolean;
  style?: StyleProp<ViewStyle>;
}

export interface SheetFooterProps {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

interface SheetContextValue {
  close: () => void;
  swipe: GestureResponderHandlers | undefined;
  titleId: string;
  testID: string | undefined;
}

const SheetContext = createContext<SheetContextValue | null>(null);

/** Inside a body already, where a second one must not scroll inside the first. */
const InBodyContext = createContext(false);

function useSheet(): SheetContextValue {
  const sheet = useContext(SheetContext);
  if (!sheet) throw new Error("Sheet.Header, Sheet.Body and Sheet.Footer must be inside a <Sheet>.");
  return sheet;
}

const LEAST_HEIGHT: Record<SheetSize, DimensionValue | undefined> = {
  auto: undefined, sm: "25%", md: "50%", lg: "75%", xl: "90%", full: "100%",
};

/** Far enough (points) or fast enough (points per millisecond) to mean "close". */
const SWIPE = { distance: 100, speed: 0.8 };

/** `true` until the phone has answered: showing no motion is the safe mistake. */
function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(true);
  useEffect(() => {
    let live = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((on) => {
      if (live) setReduce(on);
    });
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduce);
    return () => {
      live = false;
      subscription.remove();
    };
  }, []);
  return reduce;
}

/** Whether the keyboard covers the bottom of the screen. */
function useKeyboard(): boolean {
  const [up, setUp] = useState(false);
  useEffect(() => {
    // Android has no "will" events.
    const [show, hide] = Platform.OS === "ios"
      ? (["keyboardWillShow", "keyboardWillHide"] as const)
      : (["keyboardDidShow", "keyboardDidHide"] as const);
    const subscriptions = [Keyboard.addListener(show, () => setUp(true)), Keyboard.addListener(hide, () => setUp(false))];
    return () => subscriptions.forEach((s) => s.remove());
  }, []);
  return up;
}

function SheetRoot({
  children, open, onOpenChange, size = "auto", dismissOnBackdrop = true, dismissOnSwipe = true, insets,
  accessibilityLabel, style, testID,
}: SheetProps) {
  const { colors, shape } = useTheme();
  const { height } = useWindowDimensions();
  const reduceMotion = useReduceMotion();
  const keyboard = useKeyboard();
  const titleId = useId();

  // Drawn while open, and after that until it has slid out.
  const [drawn, setDrawn] = useState(open);
  if (open && !drawn) setDrawn(true);

  const [progress] = useState(() => new Animated.Value(0));
  const [drag] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!drawn) return;
    if (reduceMotion) {
      progress.setValue(open ? 1 : 0);
      if (!open) setDrawn(false);
      return;
    }
    if (open) drag.setValue(0);
    const slide = Animated.timing(progress, { toValue: open ? 1 : 0, duration: open ? 250 : 200, useNativeDriver: true });
    slide.start(({ finished }) => {
      if (finished && !open) setDrawn(false);
    });
    return () => slide.stop();
  }, [open, drawn, reduceMotion, progress, drag]);

  // The one way out. Every gesture and button below ends here.
  const latest = useRef({ onOpenChange, reduceMotion });
  useEffect(() => {
    latest.current = { onOpenChange, reduceMotion };
  });
  const [close] = useState(() => () => latest.current.onOpenChange(false));

  const swipe = useMemo(() => {
    if (!dismissOnSwipe) return undefined;
    const settle = () => {
      if (latest.current.reduceMotion) drag.setValue(0);
      else Animated.timing(drag, { toValue: 0, duration: 150, useNativeDriver: true }).start();
    };
    // A swipe that starts on the close button is taken over from it. React Native then counts
    // from 0 again, so this is how far the finger was: on a busy phone, all the way.
    let asked = 0;
    let before = 0;
    return PanResponder.create({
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
        // Back to its place either way: `open` decides whether it leaves.
        settle();
        const dy = before + g.dy;
        if (dy > 0 && (dy > SWIPE.distance || g.vy > SWIPE.speed)) close();
      },
      onPanResponderTerminate: settle,
    }).panHandlers;
  }, [dismissOnSwipe, drag, close]);

  const context = useMemo(() => ({ close, swipe, titleId, testID }), [close, swipe, titleId, testID]);

  if (!drawn) return null;

  const parts = Children.toArray(children);
  const is = (part: unknown) => (child: ReactNode) => isValidElement(child) && child.type === part;
  const loose = parts.filter((c) => !is(SheetHeader)(c) && !is(SheetFooter)(c));
  const composed = loose.length === 0 || loose.some(is(SheetBody));
  const translateY = Animated.add(progress.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }), drag);

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      supportedOrientations={["portrait", "portrait-upside-down", "landscape", "landscape-left", "landscape-right"]}
      onRequestClose={close}
      testID={partId(testID, "modal")}
    >
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0, 0, 0, 0.4)", opacity: progress }]}>
        {/* Not for screen readers: they have the close button, back and the escape gesture. */}
        <Pressable
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          testID={partId(testID, "backdrop")}
          onPress={dismissOnBackdrop ? close : undefined}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      {/* Its padding is the keyboard's height, so the sheet and its share of the height sit above it. */}
      <KeyboardAvoidingView
        behavior="padding"
        pointerEvents={open ? "box-none" : "none"}
        testID={partId(testID, "frame")}
        style={{ flex: 1 }}
      >
        <View pointerEvents="box-none" style={{ flex: 1, justifyContent: "flex-end", paddingTop: insets?.top ?? 0 }}>
          <Animated.View
            role="dialog"
            accessibilityViewIsModal
            accessibilityLabel={accessibilityLabel}
            accessibilityLabelledBy={accessibilityLabel ? undefined : titleId}
            onAccessibilityEscape={close}
            testID={testID}
            style={[
              {
                minHeight: LEAST_HEIGHT[size],
                maxHeight: size === "full" ? "100%" : "90%",
                paddingBottom: keyboard ? 0 : (insets?.bottom ?? 0),
                borderTopStartRadius: shape["radius-modal"],
                borderTopEndRadius: shape["radius-modal"],
                overflow: "hidden",
                backgroundColor: colors.surface,
              },
              style,
              { transform: [{ translateY }] },
            ]}
          >
            <SheetContext.Provider value={context}>
              {swipe ? (
                <View
                  {...swipe}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  testID={partId(testID, "handle")}
                  style={{ alignItems: "center", paddingVertical: 10 }}
                >
                  <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: colors["border-strong"] }} />
                </View>
              ) : null}
              {composed ? parts : (
                <>
                  {parts.filter(is(SheetHeader))}
                  <SheetBody>{loose}</SheetBody>
                  {parts.filter(is(SheetFooter))}
                </>
              )}
            </SheetContext.Provider>
          </Animated.View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function SheetHeader({ children, closable = true, closeLabel = "Close", style }: SheetHeaderProps) {
  const { colors } = useTheme();
  const { close, swipe, titleId, testID } = useSheet();
  return (
    <View
      {...swipe}
      testID={partId(testID, "header")}
      style={[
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
          backgroundColor: colors["modal-header-bg"],
        },
        style,
      ]}
    >
      <View nativeID={titleId} style={{ flex: 1, paddingVertical: 8 }}>
        {textOr(children, {
          weight: "semibold",
          role: "heading",
          testID: partId(testID, "title"),
          style: { color: colors["modal-header-text"] },
        })}
      </View>
      {closable ? (
        <Pressable
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel={closeLabel}
          testID={partId(testID, "close")}
          style={({ pressed }) => ({
            minWidth: TOUCH,
            minHeight: TOUCH,
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 8,
            backgroundColor: pressed ? colors["surface-muted"] : "transparent",
          })}
        >
          {/* Drawn here, so the sheet needs no icon registered and the package no icon set. */}
          <Svg width={20} height={20} viewBox="0 0 24 24" stroke={colors["text-muted"]} strokeWidth={2} strokeLinecap="round">
            <Path d="M6 6L18 18M18 6L6 18" />
          </Svg>
        </Pressable>
      ) : null}
    </View>
  );
}

function SheetBody({ children, scroll = true, style }: SheetBodyProps) {
  const testID = partId(useSheet().testID, "body");
  const nested = useContext(InBodyContext);
  const content = <InBodyContext.Provider value>{textOr(children)}</InBodyContext.Provider>;
  if (nested) return <View style={style}>{content}</View>;
  // Shrinks when the sheet is at its full height, so header and footer stay on screen.
  if (!scroll) return <View testID={testID} style={[{ flexGrow: 1, flexShrink: 1 }, style]}>{content}</View>;
  return (
    <ScrollView
      testID={testID}
      keyboardShouldPersistTaps="handled"
      style={{ flexGrow: 1, flexShrink: 1 }}
      contentContainerStyle={[{ paddingHorizontal: 16, paddingVertical: 12 }, style]}
    >
      {content}
    </ScrollView>
  );
}

function SheetFooter({ children, style }: SheetFooterProps) {
  const { colors } = useTheme();
  const { testID } = useSheet();
  return (
    <View
      testID={partId(testID, "footer")}
      style={[
        {
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "flex-end",
          gap: 8,
          paddingHorizontal: 16,
          paddingVertical: 12,
          borderTopWidth: 1,
          borderTopColor: colors.border,
        },
        style,
      ]}
    >
      {textOr(children)}
    </View>
  );
}

export const Sheet = Object.assign(SheetRoot, { Header: SheetHeader, Body: SheetBody, Footer: SheetFooter });
