import Rocket from "lucide-react-native/icons/rocket";
import ArrowRight from "lucide-react-native/icons/arrow-right";
import { Text as NativeText, View } from "react-native";
import { act, render, screen } from "@testing-library/react-native";
import { configureIcons, Icon, registerIconAddendum, registerIcons, registerIconSet, resolveIcon, Text } from "../src";
import { DARK_COLORS, LIGHT_COLORS } from "../src/theme/tokens.generated";
import { HIDDEN, part, renderIn, styleOf } from "./helpers";

describe("Text", () => {
  test("defaults to md, normal weight and the text token", async () => {
    await renderIn("light", <Text testID="t">Hello</Text>);
    expect(screen.getByText("Hello")).toBe(part("t"));
    expect(styleOf(part("t"))).toMatchObject({ fontSize: 16, lineHeight: 24, fontWeight: "400", color: LIGHT_COLORS.text });
  });

  test("dark mode uses the dark token", async () => {
    await renderIn("dark", <Text testID="t" color="muted">Hello</Text>);
    expect(styleOf(part("t")).color).toBe(DARK_COLORS["text-muted"]);
  });

  test.each([
    ["xs", 12],
    ["sm", 14],
    ["md", 16],
    ["lg", 18],
  ] as const)("size %s is %d points", async (size, points) => {
    await renderIn("light", <Text testID="t" size={size}>Hello</Text>);
    expect(styleOf(part("t")).fontSize).toBe(points);
  });

  test("your style wins, and native props pass through", async () => {
    await renderIn("light", <Text testID="t" weight="bold" style={{ color: "#123456" }} role="heading">Title</Text>);
    expect(styleOf(part("t"))).toMatchObject({ color: "#123456", fontWeight: "700" });
    expect(screen.getByRole("heading", { name: "Title" })).toBeOnTheScreen();
  });
});

describe("Icon", () => {
  const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
  beforeEach(() => warn.mockClear());

  test("an unregistered name draws an empty box and says how to register it, once", async () => {
    await renderIn("light", <><Icon name="cloud-off" testID="i" /><Icon name="cloud-off" /></>);
    expect(part("i").children).toHaveLength(0);
    expect(styleOf(part("i"))).toMatchObject({ width: 20, height: 20 });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]![0]).toContain("lucide-react-native/icons/cloud-off");
  });

  test("a registered icon is found by its kebab-case name", () => {
    registerIcons({ Rocket, ArrowRight });
    expect(resolveIcon("rocket")).toBe(Rocket);
    expect(resolveIcon("arrow-right")).toBe(ArrowRight);
    expect(resolveIcon("nope")).toBeNull();
  });

  test("an icon registered after the first draw appears", async () => {
    const Late = () => <NativeText>late icon</NativeText>;
    await renderIn("light", <Icon name="late" testID="i" />);
    expect(part("i").children).toHaveLength(0);
    await act(async () => registerIcons({ Late }));
    expect(part("i")).toHaveTextContent("late icon");
  });

  test("size and colour reach the icon", async () => {
    const Probe = ({ size, color }: { size?: number | string; color?: string }) => <NativeText>{`${size} ${color}`}</NativeText>;
    registerIcons({ Probe });
    const view = await renderIn("dark", <Icon name="probe" size="lg" testID="i" />);
    expect(part("i")).toHaveTextContent(`24 ${DARK_COLORS.text}`);
    await view.unmount();
    await renderIn("dark", <Icon name="probe" size="xs" color="#ff0000" testID="i" />);
    expect(part("i")).toHaveTextContent("12 #ff0000");
  });

  test("silent by default, an image with a name when labelled", async () => {
    registerIcons({ Rocket });
    await render(<View><Icon name="rocket" testID="quiet" /><Icon name="rocket" accessibilityLabel="Launch" /></View>);
    expect(screen.queryByTestId("quiet")).toBeNull();
    expect(screen.getByTestId("quiet", HIDDEN)).toBeTruthy();
    expect(screen.getByRole("img", { name: "Launch" })).toBeOnTheScreen();
  });

  test("a set, an addendum and the default set resolve in react-fancy's order", () => {
    const Mark = () => null;
    const Other = () => null;
    registerIconSet("brand", { resolve: (name) => (name === "mark" ? Mark : null) });
    registerIconAddendum({ resolve: (name) => (name === "mark" || name === "extra" ? Other : null) });
    expect(resolveIcon("mark", "brand")).toBe(Mark);
    expect(resolveIcon("mark")).toBe(Other);
    expect(resolveIcon("extra", "brand")).toBe(Other);
    configureIcons({ defaultSet: "brand" });
    expect(resolveIcon("mark")).toBe(Mark);
    configureIcons({ defaultSet: "lucide" });
  });
});
