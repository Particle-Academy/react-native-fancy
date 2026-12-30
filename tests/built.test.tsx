import { fireEvent, render, screen } from "@testing-library/react-native";
import type * as Fancy from "../src";

// The CommonJS build is what Jest loads in an app that uses this package, with no setting for it.
const built = require("../dist/index.cjs") as typeof Fancy;

test("the built package renders and answers in an app's own tests", async () => {
  const { Button, Card, Sheet, ThemeProvider } = built;
  const onOpenChange = jest.fn();
  await render(
    <ThemeProvider mode="dark">
      <Card><Card.Header heading="Card" /></Card>
      <Sheet open onOpenChange={onOpenChange}>
        <Sheet.Header>Title</Sheet.Header>
        <Sheet.Footer><Button onPress={() => onOpenChange("done")}>Done</Button></Sheet.Footer>
      </Sheet>
    </ThemeProvider>,
  );
  await fireEvent.press(screen.getByRole("button", { name: "Done" }));
  await fireEvent.press(screen.getByRole("button", { name: "Close" }));
  expect(onOpenChange.mock.calls).toEqual([["done"], [false]]);
});

test("it exports what the source exports", () => {
  expect(Object.keys(built).sort()).toEqual(Object.keys(require("../src")).sort());
});
