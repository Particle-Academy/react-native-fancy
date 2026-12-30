import { Appearance, Text as NativeText, useColorScheme } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { Text, ThemeProvider, useTheme } from "../src";
import { MODES, part, renderIn, styleOf } from "./helpers";

jest.mock("react-native/Libraries/Utilities/useColorScheme", () => ({ __esModule: true, default: jest.fn() }));
// The word for "no setting" differs per React Native: null in 0.88, "unspecified" in 0.86.
const phoneIs = (scheme: string | null) => jest.mocked(useColorScheme).mockReturnValue(scheme as ReturnType<typeof useColorScheme>);

function Probe({ id = "probe" }: { id?: string }) {
  const theme = useTheme();
  return (
    <NativeText testID={id} style={{ color: theme.colors["modal-header-text"], backgroundColor: theme.colors.surface }}>
      {theme.mode}
    </NativeText>
  );
}

beforeEach(() => phoneIs("light"));

test.each(MODES)("follows a phone set to %s, with and without a provider", async (scheme) => {
  phoneIs(scheme);
  await render(
    <>
      <Probe id="bare" />
      <ThemeProvider>
        <Probe id="default" />
      </ThemeProvider>
      <ThemeProvider mode="system">
        <Probe id="system" />
      </ThemeProvider>
    </>,
  );
  for (const id of ["bare", "default", "system"]) expect(part(id)).toHaveTextContent(scheme);
});

test.each([null, "unspecified"])("a phone that reports %s gets light", async (nothing) => {
  phoneIs(nothing);
  await render(<Probe />);
  expect(part("probe")).toHaveTextContent("light");
});

test("changes when the phone's setting changes", async () => {
  const view = await render(<Probe />);
  phoneIs("dark");
  await view.rerender(<Probe />);
  expect(part("probe")).toHaveTextContent("dark");
});

test.each(MODES)("mode=%s wins over the phone", async (mode) => {
  phoneIs(mode === "light" ? "dark" : "light");
  await renderIn(mode, <Probe />);
  expect(part("probe")).toHaveTextContent(mode);
});

test("a token override reaches its own mode only", async () => {
  const tokens = { light: { surface: "#fff8ee" }, dark: { surface: "#101820" } };
  const view = await renderIn("light", <Probe />, tokens);
  expect(styleOf(part("probe")).backgroundColor).toBe("#fff8ee");
  await view.unmount();
  await renderIn("dark", <Probe />, tokens);
  expect(styleOf(part("probe")).backgroundColor).toBe("#101820");
});

test("modal-header-text follows an overridden text, until it is set itself", async () => {
  const view = await renderIn("light", <Probe />, { light: { text: "#112233" } });
  expect(styleOf(part("probe")).color).toBe("#112233");
  await view.unmount();
  await renderIn("light", <Probe />, { light: { text: "#112233", "modal-header-text": "#445566" } });
  expect(styleOf(part("probe")).color).toBe("#445566");
});

test("an undefined override is no override", async () => {
  await renderIn("light", <Probe />, { light: { surface: undefined } });
  expect(styleOf(part("probe")).backgroundColor).toBe("#ffffff");
});

test("palette overrides replace one step and keep the others", async () => {
  function Steps() {
    const { palette } = useTheme();
    return <NativeText testID="steps">{`${palette.accent[600]} ${palette.accent[700]}`}</NativeText>;
  }
  await renderIn("light", <Steps />, { palette: { accent: { 600: "#abcdef" } } });
  expect(part("steps")).toHaveTextContent("#abcdef #7008e7");
});

test("overriding error repaints danger text", async () => {
  await renderIn("light", <Text testID="t" color="danger">No</Text>, { light: { error: "#990000" } });
  expect(styleOf(screen.getByTestId("t")).color).toBe("#990000");
});

test("the provider never changes the phone's own setting", async () => {
  const set = jest.spyOn(Appearance, "setColorScheme");
  await renderIn("dark", <Probe />);
  expect(set).not.toHaveBeenCalled();
});
