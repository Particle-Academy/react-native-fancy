import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { screen } from "@testing-library/react-native";
import { Button, Card, Input, List, registerIcons, Sheet, Text, Textarea } from "../src";
import { DARK_COLORS, LIGHT_COLORS } from "../src/theme/tokens.generated";
import { MODES, renderIn, styleOf, textContrasts, walk } from "./helpers";

const noop = () => {};

function Everything() {
  return (
    <>
      <Text>Text</Text>
      <Button icon="x">Button</Button>
      <Input testID="input" label="Input" description="Help" value="v" onChange={noop} />
      <Textarea testID="area" label="Area" error="Wrong" required value="v" onChange={noop} />
      <Card variant="muted">
        <Card.Header heading="Card" description="About" />
        <Card.Body><Input testID="inner" label="Inner" error="Wrong" value="" onChange={noop} /></Card.Body>
        <Card.Footer>Foot</Card.Footer>
      </Card>
      <List items={[{ id: "1", title: "Row", meta: "Meta", value: "9" }]} loading />
      <List items={[]} />
      <Sheet open onOpenChange={noop}>
        <Sheet.Header>Sheet</Sheet.Header>
        <Sheet.Body>Inside</Sheet.Body>
        <Sheet.Footer><Button color="info">Done</Button></Sheet.Footer>
      </Sheet>
    </>
  );
}

beforeAll(() => registerIcons({ X: () => null }));

test.each(MODES)("%s: all text is at least 4.5:1 on what is behind it", async (mode) => {
  await renderIn(mode, <Everything />);
  const all = textContrasts((mode === "light" ? LIGHT_COLORS : DARK_COLORS).surface);
  expect(all.length).toBeGreaterThan(20);
  expect(all.filter((t) => t.ratio < 4.5)).toEqual([]);
});

test("text follows the system size and nothing around it has a fixed height", async () => {
  await renderIn("light", <Everything />);
  const problems: string[] = [];
  let texts = 0;
  const holdsText = (node: any): boolean =>
    typeof node === "string" || node.type === "TextInput" || (node.children ?? []).some(holdsText);
  walk((node) => {
    if (node.type === "Text" || node.type === "TextInput") {
      texts += 1;
      if (node.props.allowFontScaling === false) problems.push("allowFontScaling is off");
      if (node.props.maxFontSizeMultiplier) problems.push("maxFontSizeMultiplier is set");
      if (node.props.numberOfLines && node.type === "Text") problems.push("numberOfLines cuts text");
    }
    if (holdsText(node) && styleOf(node).height !== undefined) problems.push(`${node.type} has a fixed height`);
  }, "#ffffff");
  expect(texts).toBeGreaterThan(20);
  expect(problems).toEqual([]);
});

test("no test handle appears that was not asked for", async () => {
  await renderIn("light", <Button icon="x" loading>Go</Button>);
  expect(screen.queryByTestId(/undefined/, { includeHiddenElements: true })).toBeNull();
});

test("the source imports no whole icon set and nothing unapproved", () => {
  const files = ["", "theme", "components"].flatMap((dir) =>
    readdirSync(join(__dirname, "../src", dir)).filter((f) => /[.]tsx?$/.test(f)).map((f) => join(__dirname, "../src", dir, f)),
  );
  expect(files.length).toBeGreaterThan(8);
  const imports = files.flatMap((f) => [...readFileSync(f, "utf8").matchAll(/^(?:import|export|[}]).* from "([^".][^"]*)"/gm)].map((m) => m[1]!));
  expect([...new Set(imports)].sort()).toEqual(["react", "react-native", "react-native-svg"]);
});
