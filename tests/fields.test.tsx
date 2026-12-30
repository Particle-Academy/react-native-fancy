import { createRef, useState, type ComponentRef } from "react";
import { AccessibilityInfo, Dimensions, Platform, type TextInput } from "react-native";
import { fireEvent, screen, userEvent } from "@testing-library/react-native";
import { Input, Textarea, type InputProps } from "../src";
import { DARK_COLORS, LIGHT_COLORS, PALETTE } from "../src/theme/tokens.generated";
import { maybePart, part, renderIn, styleOf } from "./helpers";

const noop = () => {};

function Controlled({ as: Field, ...props }: { as: typeof Input | typeof Textarea; label: string; onChange?: (v: string) => void }) {
  const [value, setValue] = useState("");
  return <Field testID="f" {...props} value={value} onChange={(v) => { setValue(v); props.onChange?.(v); }} />;
}

describe.each([
  ["Input", Input],
  ["Textarea", Textarea],
] as const)("%s", (_name, Field) => {
  test("onChange gets the text, and value is what is shown", async () => {
    const onChange = jest.fn();
    await renderIn("light", <Controlled as={Field} label="Name" onChange={onChange} />);
    await userEvent.type(screen.getByLabelText("Name"), "Ann");
    expect(onChange).toHaveBeenLastCalledWith("Ann");
    expect(part("f")).toHaveDisplayValue("Ann");
  });

  test("controlled: a parent that keeps its value keeps the field", async () => {
    await renderIn("light", <Field testID="f" label="Name" value="fixed" onChange={noop} />);
    await fireEvent.changeText(part("f"), "other");
    expect(part("f")).toHaveDisplayValue("fixed");
  });

  test("onValueChange is the same call, as on the web", async () => {
    const onValueChange = jest.fn();
    await renderIn("light", <Field testID="f" value="" onValueChange={onValueChange} />);
    await fireEvent.changeText(part("f"), "x");
    expect(onValueChange).toHaveBeenCalledWith("x");
  });

  test("label and description are drawn, and spoken with the field instead of twice", async () => {
    await renderIn("light", <Field testID="f" label="Name" description="As on your card" value="" onChange={noop} />);
    expect(part("f-label")).toHaveTextContent("Name");
    expect(part("f-description")).toHaveTextContent("As on your card");
    expect(part("f")).toHaveAccessibleName("Name");
    expect(part("f").props.accessibilityHint).toBe("As on your card");
    expect(screen.queryByTestId("f-label")).toBeNull();
    expect(screen.queryByTestId("f-description")).toBeNull();
  });

  test("labelHidden keeps the spoken name only", async () => {
    await renderIn("light", <Field testID="f" label="Search" labelHidden value="" onChange={noop} />);
    expect(maybePart("f-label")).toBeNull();
    expect(screen.getByLabelText("Search")).toBeOnTheScreen();
  });

  test("an error replaces the description, turns the outline red and is spoken", async () => {
    await renderIn("light", <Field testID="f" label="Name" description="Help" error="Enter a name" value="" onChange={noop} />);
    expect(maybePart("f-description")).toBeNull();
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a name");
    expect(part("f-error").props.accessibilityLiveRegion).toBe("assertive");
    expect(part("f")).toHaveAccessibleName("Name, invalid");
    expect(part("f").props.accessibilityHint).toBe("Enter a name");
    expect(styleOf(part("f-control")).borderColor).toBe(PALETTE.danger[500]);
  });

  test("invalid without a message", async () => {
    await renderIn("light", <Field testID="f" label="Name" invalid value="" onChange={noop} />);
    expect(part("f")).toHaveAccessibleName("Name, invalid");
    expect(maybePart("f-error")).toBeNull();
  });

  test("the words `required` and `invalid` can be replaced", async () => {
    await renderIn(
      "light",
      <Field testID="f" label="Nombre" required requiredLabel="obligatorio" invalid invalidLabel="no válido" value="" onChange={noop} />,
    );
    expect(part("f")).toHaveAccessibleName("Nombre, obligatorio, no válido");
    expect(part("f-label")).toHaveTextContent("Nombre *");
  });

  test("disabled: cannot be edited, and says so", async () => {
    const onChange = jest.fn();
    await renderIn("light", <Field testID="f" label="Name" disabled value="" onChange={onChange} />);
    expect(part("f")).toBeDisabled();
    expect(part("f").props.editable).toBe(false);
    await userEvent.type(part("f"), "x");
    expect(onChange).not.toHaveBeenCalled();
  });

  test("the outline shows focus, and your onFocus and onBlur still run", async () => {
    const onFocus = jest.fn();
    const onBlur = jest.fn();
    await renderIn("light", <Field testID="f" value="" onChange={noop} onFocus={onFocus} onBlur={onBlur} />);
    expect(styleOf(part("f-control")).borderColor).toBe(LIGHT_COLORS["border-strong"]);
    await fireEvent(part("f"), "focus");
    expect(styleOf(part("f-control")).borderColor).toBe(LIGHT_COLORS.focus);
    await fireEvent(part("f"), "blur");
    expect(styleOf(part("f-control")).borderColor).toBe(LIGHT_COLORS["border-strong"]);
    expect([onFocus.mock.calls.length, onBlur.mock.calls.length]).toEqual([1, 1]);
  });

  test("dark mode uses the dark tokens, keyboard included", async () => {
    await renderIn("dark", <Field testID="f" value="x" onChange={noop} />);
    expect(styleOf(part("f-control")).backgroundColor).toBe(DARK_COLORS.input);
    expect(styleOf(part("f")).color).toBe(DARK_COLORS.text);
    expect(part("f").props.placeholderTextColor).toBe(DARK_COLORS["text-muted"]);
    expect(part("f").props.keyboardAppearance).toBe("dark");
  });

  test("every size takes a touch at least 44 high, inside its border, and has no fixed height", async () => {
    for (const size of ["xs", "sm", "md", "lg", "xl"] as const) {
      const view = await renderIn("light", <Field testID="f" size={size} value="" onChange={noop} />);
      const { minHeight, borderWidth } = styleOf(part("f-control"));
      expect(minHeight - 2 * borderWidth).toBeGreaterThanOrEqual(44);
      expect(styleOf(part("f-control")).height).toBeUndefined();
      await view.unmount();
    }
  });

  test("ref is the native text input", async () => {
    const ref = createRef<ComponentRef<typeof TextInput>>();
    await renderIn("light", <Field ref={ref} value="" onChange={noop} />);
    expect(typeof ref.current?.focus).toBe("function");
  });
});

describe("a new error on iOS, which has no live regions", () => {
  const announce = jest.mocked(AccessibilityInfo.announceForAccessibility);
  beforeEach(() => announce.mockClear());

  test("is announced once when it appears, not when it was there already", async () => {
    expect(Platform.OS).toBe("ios");
    const field = (error?: string) => <Input label="Email" error={error} value="" onChange={noop} />;
    const view = await renderIn("light", field("Old"));
    expect(announce).not.toHaveBeenCalled();
    await view.rerender(field());
    await view.rerender(field("Enter an address"));
    await view.rerender(field("Enter an address"));
    expect(announce.mock.calls).toEqual([["Email: Enter an address"]]);
  });
});

describe("Input types", () => {
  const cases: Array<[NonNullable<InputProps["type"]>, Record<string, unknown>]> = [
    ["text", { secureTextEntry: false }],
    ["email", { keyboardType: "email-address", autoCapitalize: "none", autoCorrect: false }],
    ["password", { secureTextEntry: true, autoCapitalize: "none", autoCorrect: false }],
    ["number", { keyboardType: "decimal-pad" }],
    ["tel", { keyboardType: "phone-pad" }],
    ["url", { keyboardType: "url", autoCapitalize: "none", autoCorrect: false }],
    ["search", { returnKeyType: "search" }],
  ];
  test.each(cases)("%s", async (type, props) => {
    await renderIn("light", <Input testID="f" type={type} value="" onChange={noop} />);
    expect(part("f").props).toMatchObject(props);
  });

  test("your own keyboardType wins", async () => {
    await renderIn("light", <Input testID="f" type="number" keyboardType="number-pad" value="" onChange={noop} />);
    expect(part("f").props.keyboardType).toBe("number-pad");
  });

  test("leading and trailing sit inside the outline, around the text", async () => {
    await renderIn("light", <Input testID="f" leading="€" trailing="EUR" value="" onChange={noop} />);
    expect(part("f-control").children.map((c) => (typeof c === "string" ? c : c.props.testID))).toEqual(["f-leading", "f", "f-trailing"]);
    expect(part("f-leading")).toHaveTextContent("€");
  });
});

describe("Textarea rows", () => {
  const box = () => styleOf(part("f"));
  // One row at the system text size of the phone under test, which is 200%.
  const { fontScale } = Dimensions.get("window");
  const ROW = 24 * fontScale;
  test("the phone under test has large text on", () => expect(fontScale).toBe(2));

  test("starts at three rows and grows with the text", async () => {
    await renderIn("light", <Textarea testID="f" value="" onChange={noop} />);
    expect(part("f").props.multiline).toBe(true);
    expect(box().minHeight).toBeGreaterThanOrEqual(3 * ROW);
    expect(box().maxHeight).toBeUndefined();
  });

  test("maxRows is where it starts to scroll by itself", async () => {
    await renderIn("light", <Textarea testID="f" minRows={2} maxRows={5} value="" onChange={noop} />);
    expect(box().maxHeight - box().minHeight).toBe(3 * ROW);
  });

  test("autoResize={false} keeps it at minRows", async () => {
    await renderIn("light", <Textarea testID="f" minRows={4} autoResize={false} value="" onChange={noop} />);
    expect(box().maxHeight).toBe(box().minHeight);
  });
});
