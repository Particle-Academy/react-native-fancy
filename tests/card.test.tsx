import { Text as NativeText, View } from "react-native";
import { screen, userEvent } from "@testing-library/react-native";
import { Button, Card, Text } from "../src";
import { DARK_COLORS, LIGHT_COLORS } from "../src/theme/tokens.generated";
import { maybePart, MODES, part, renderIn, styleOf, textContrasts } from "./helpers";

test("header, body and footer", async () => {
  await renderIn(
    "light",
    <Card testID="c">
      <Card.Header heading="Invoice" description="Due Friday" actions={<Button>Pay</Button>} />
      <Card.Body>Total 40</Card.Body>
      <Card.Footer>Thanks</Card.Footer>
    </Card>,
  );
  expect(screen.getByRole("heading", { name: "Invoice" })).toBe(part("c-header-heading"));
  expect(part("c-header-description")).toHaveTextContent("Due Friday");
  expect(part("c-header-actions")).toBeTruthy();
  expect(part("c-body")).toHaveTextContent("Total 40");
  expect(part("c-footer")).toHaveTextContent("Thanks");
});

test("children replace heading, description and actions", async () => {
  await renderIn("light", <Card testID="c"><Card.Header heading="No">Yes</Card.Header></Card>);
  expect(part("c-header")).toHaveTextContent("Yes");
  expect(maybePart("c-header-heading")).toBeNull();
});

test("a part's own testID wins over the card's", async () => {
  await renderIn("light", <Card testID="c"><Card.Body testID="mine">x</Card.Body></Card>);
  expect(part("mine")).toBeTruthy();
  expect(maybePart("c-body")).toBeNull();
});

test("light and dark, and the variants", async () => {
  const look = async (mode: "light" | "dark", variant?: "elevated" | "flat" | "muted") => {
    const view = await renderIn(mode, <Card testID="c" variant={variant}><Text>x</Text></Card>);
    const style = styleOf(part("c"));
    await view.unmount();
    return style;
  };
  expect(await look("light")).toMatchObject({ backgroundColor: LIGHT_COLORS.surface, borderColor: LIGHT_COLORS.border });
  expect(await look("dark")).toMatchObject({ backgroundColor: DARK_COLORS.surface, borderColor: DARK_COLORS.border });
  expect((await look("light", "elevated")).boxShadow).toBeTruthy();
  expect((await look("dark", "flat")).backgroundColor).toBe(DARK_COLORS["surface-hover"]);
  expect((await look("light", "muted")).backgroundColor).toBe(LIGHT_COLORS["surface-muted"]);
});

test("padding goes on each direct child, from size unless padding is given", async () => {
  const left = async (props: object) => {
    const view = await renderIn("light", <Card {...props}><View testID="x" /><Card.Body testID="y">b</Card.Body></Card>);
    const found = [styleOf(part("x").parent!).paddingHorizontal, styleOf(part("y")).paddingHorizontal];
    await view.unmount();
    return found;
  };
  expect(await left({})).toEqual([16, 16]);
  expect(await left({ size: "lg" })).toEqual([24, 24]);
  expect(await left({ size: "lg", padding: "xs" })).toEqual([8, 8]);
  expect(await left({ padding: "none" })).toEqual([0, 0]);
});

test("sections: divided draws a rule, plain does not, banded fills", async () => {
  const header = async (sections?: "plain" | "banded") => {
    const view = await renderIn("light", <Card sections={sections}><Card.Header testID="h" heading="H" /></Card>);
    const style = styleOf(part("h"));
    await view.unmount();
    return style;
  };
  expect((await header()).borderBottomWidth).toBe(1);
  expect((await header("plain")).borderBottomWidth).toBeUndefined();
  expect((await header("banded")).backgroundColor).toBe(LIGHT_COLORS["surface-hover"]);
});

test("with onPress the whole card is one button", async () => {
  const onPress = jest.fn();
  await renderIn("light", <Card onPress={onPress} accessibilityLabel="Open invoice"><Card.Body>40</Card.Body></Card>);
  await userEvent.press(screen.getByRole("button", { name: "Open invoice" }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

test("without onPress it is not a button, and a disabled one cannot be pressed", async () => {
  const view = await renderIn("light", <Card><Card.Body>40</Card.Body></Card>);
  expect(screen.queryByRole("button")).toBeNull();
  await view.unmount();
  const onPress = jest.fn();
  await renderIn("light", <Card testID="c" onPress={onPress} disabled><Card.Body>40</Card.Body></Card>);
  expect(part("c")).toBeDisabled();
  await userEvent.press(part("c"));
  expect(onPress).not.toHaveBeenCalled();
});

describe.each(MODES)("%s contrast", (mode) => {
  test.each(["outlined", "elevated", "flat", "muted"] as const)("every text colour is readable on %s", async (variant) => {
    await renderIn(
      mode,
      <Card variant={variant} sections="banded">
        <Card.Header heading="H" description="D" />
        <Card.Body>
          {(["default", "muted", "accent", "danger", "success"] as const).map((c) => <Text key={c} color={c}>{c}</Text>)}
        </Card.Body>
      </Card>,
    );
    const all = textContrasts((mode === "light" ? LIGHT_COLORS : DARK_COLORS).surface);
    expect(all).toHaveLength(7);
    for (const { text, ratio } of all) expect([text, ratio >= 4.5]).toEqual([text, true]);
  });
});

test("a component of yours keeps its place inside a card", async () => {
  const Mine = () => <NativeText>mine</NativeText>;
  await renderIn("light", <Card testID="c"><Mine />{null}{false}</Card>);
  expect(part("c").children).toHaveLength(1);
});
