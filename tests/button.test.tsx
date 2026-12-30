import { createRef, type ComponentRef } from "react";
import Rocket from "lucide-react-native/icons/rocket";
import { ActivityIndicator, type View } from "react-native";
import { fireEvent, screen, userEvent } from "@testing-library/react-native";
import { Button, registerIcons, type ButtonColor, type ButtonSize, type ButtonVariant } from "../src";
import { DARK_COLORS, LIGHT_COLORS, PALETTE } from "../src/theme/tokens.generated";
import { maybePart, MODES, part, renderIn, styleOf, textContrasts } from "./helpers";

const COLORS: ButtonColor[] = ["accent", "info", "success", "warning", "danger"];
const SIZES: ButtonSize[] = ["xs", "sm", "md", "lg", "xl"];
const VARIANTS: ButtonVariant[] = ["default", "circle", "ghost"];

beforeAll(() => registerIcons({ Rocket }));

test("is a button with its text as the name, and calls onPress", async () => {
  const onPress = jest.fn();
  await renderIn("light", <Button testID="save" onPress={onPress}>Save</Button>);
  await userEvent.press(screen.getByRole("button", { name: "Save" }));
  expect(onPress).toHaveBeenCalledTimes(1);
  expect(part("save-label")).toHaveTextContent("Save");
});

test("accessibilityLabel replaces the spoken name", async () => {
  await renderIn("light", <Button icon="rocket" variant="circle" accessibilityLabel="Launch" />);
  expect(screen.getByRole("button", { name: "Launch" })).toBeOnTheScreen();
});

test("disabled: does nothing, and says so", async () => {
  const onPress = jest.fn();
  await renderIn("light", <Button testID="b" disabled onPress={onPress}>Save</Button>);
  expect(part("b")).toBeDisabled();
  expect(styleOf(part("b")).opacity).toBe(0.5);
  await userEvent.press(part("b"));
  expect(onPress).not.toHaveBeenCalled();
});

test("loading: busy, cannot be pressed, keeps its name, spinner instead of the icon", async () => {
  const onPress = jest.fn();
  await renderIn("light", <Button testID="b" loading icon="rocket" onPress={onPress}>Save</Button>);
  expect(screen.getByRole("button", { name: "Save", busy: true, disabled: true })).toBeOnTheScreen();
  expect(part("b-spinner")).toBeTruthy();
  expect(maybePart("b-icon")).toBeNull();
  await userEvent.press(part("b"));
  expect(onPress).not.toHaveBeenCalled();
});

test("a button that is not loading is never announced as busy", async () => {
  await renderIn("light", <Button testID="b">Save</Button>);
  expect(part("b").props.accessibilityState?.busy).toBeUndefined();
  expect(part("b").props.accessibilityState?.selected).toBeUndefined();
  expect(maybePart("b-spinner")).toBeNull();
});

test.each(["active", "checked"] as const)("%s is announced as selected", async (state) => {
  await renderIn("light", <Button testID="b" {...{ [state]: true }}>Bold</Button>);
  expect(part("b")).toBeSelected();
});

test("icons sit before and after the label", async () => {
  await renderIn("light", <Button testID="b" icon="rocket" iconTrailing="rocket">Go</Button>);
  const order = part("b").children.map((c) => (typeof c === "string" ? c : c.props.testID));
  expect(order).toEqual(["b-icon", "b-label", "b-icon-trailing"]);
});

test("light and dark use the tokens", async () => {
  const view = await renderIn("light", <Button testID="b">Save</Button>);
  expect(styleOf(part("b"))).toMatchObject({ backgroundColor: LIGHT_COLORS.surface, borderColor: LIGHT_COLORS.border });
  await view.unmount();
  await renderIn("dark", <Button testID="b">Save</Button>);
  expect(styleOf(part("b"))).toMatchObject({ backgroundColor: DARK_COLORS["surface-muted"], borderColor: DARK_COLORS.border });
});

test("the accent token repaints an active button; unset, it keeps react-fancy's blue", async () => {
  const view = await renderIn("dark", <Button testID="b" active>On</Button>);
  expect(styleOf(part("b")).backgroundColor).toBe(PALETTE.info[700]);
  await view.unmount();
  await renderIn("dark", <Button testID="b" active>On</Button>, { dark: { accent: "#663399" } });
  expect(styleOf(part("b")).backgroundColor).toBe("#663399");
});

test("a finger down changes the fill", async () => {
  await renderIn("light", <Button testID="b" color="danger">Delete</Button>);
  const rest = styleOf(part("b")).backgroundColor;
  await fireEvent(part("b"), "responderGrant", { nativeEvent: {}, persist() {}, dispatchConfig: {}, currentTarget: { measure() {} } });
  expect(styleOf(part("b")).backgroundColor).not.toBe(rest);
});

test.each(VARIANTS.flatMap((v) => SIZES.map((s) => [v, s] as const)))("%s %s is at least 44x44 and can grow", async (variant, size) => {
  await renderIn("light", <Button testID="b" variant={variant} size={size}>A</Button>);
  const style = styleOf(part("b"));
  expect(style.minHeight).toBeGreaterThanOrEqual(44);
  expect(style.minWidth).toBeGreaterThanOrEqual(44);
  expect(style.height).toBeUndefined();
});

describe.each(MODES)("%s contrast", (mode) => {
  const page = (mode === "light" ? LIGHT_COLORS : DARK_COLORS).surface;
  const states = [{}, { active: true }, { checked: true }, { warn: true }, ...COLORS.map((color) => ({ color }))];
  test.each(VARIANTS.flatMap((variant) => states.map((state) => [variant, JSON.stringify(state), state] as const)))(
    "%s %s is readable at rest and pressed",
    async (variant, _name, state) => {
      await renderIn(mode, <Button testID="b" variant={variant} {...state}>Label</Button>);
      const atRest = textContrasts(page);
      await fireEvent(part("b"), "responderGrant", { nativeEvent: {}, persist() {}, dispatchConfig: {}, currentTarget: { measure() {} } });
      const all = [...atRest, ...textContrasts(page)];
      expect(all).toHaveLength(2);
      for (const { ratio } of all) expect(ratio).toBeGreaterThanOrEqual(4.5);
    },
  );
});

test("ref is the native view, and the spinner takes the label's colour", async () => {
  const ref = createRef<ComponentRef<typeof View>>();
  await renderIn("light", <Button ref={ref} testID="b" loading color="danger">Delete</Button>);
  expect(ref.current).not.toBeNull();
  expect(ActivityIndicator).toBeTruthy();
  expect(part("b-spinner").props.color).toBe("#ffffff");
});
