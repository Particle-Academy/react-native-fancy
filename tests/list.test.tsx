import { useState } from "react";
import { FlatList, Text as NativeText } from "react-native";
import { act, fireEvent, screen, userEvent } from "@testing-library/react-native";
import { List, type ListItem } from "../src";
import { DARK_COLORS, LIGHT_COLORS } from "../src/theme/tokens.generated";
import { maybePart, MODES, part, renderIn, styleOf, textContrasts } from "./helpers";

const ITEMS: ListItem[] = [
  { id: "a", title: "Ann", meta: "Admin", value: "3" },
  { id: "b", title: "Bo" },
  { id: "c", title: "Cy", disabled: true },
];

test("draws JSON items on a FlatList", async () => {
  await renderIn("light", <List testID="l" items={JSON.parse(JSON.stringify(ITEMS))} />);
  expect(part("l").type).toBe("RCTScrollView");
  expect(FlatList).toBeTruthy();
  expect(part("l-item-a")).toHaveTextContent("AnnAdmin3");
  expect(part("l-item-b")).toHaveTextContent("Bo");
  expect(screen.queryAllByRole("button")).toHaveLength(0);
});

test("only draws the rows near the screen", async () => {
  const many = Array.from({ length: 500 }, (_, i) => ({ id: String(i), title: `Row ${i}` }));
  await renderIn("light", <List testID="l" items={many} />);
  expect(screen.getAllByText(/^Row /).length).toBeLessThan(50);
});

test("onItemPress makes each row a button and gets the item", async () => {
  const onItemPress = jest.fn();
  await renderIn("light", <List testID="l" items={ITEMS} onItemPress={onItemPress} />);
  await userEvent.press(screen.getByRole("button", { name: /Ann/ }));
  expect(onItemPress.mock.calls).toEqual([[ITEMS[0]]]);
  expect(part("l-item-c")).toBeDisabled();
  await userEvent.press(part("l-item-c"));
  expect(onItemPress).toHaveBeenCalledTimes(1);
});

test("value and onChange select one row, controlled", async () => {
  const onChange = jest.fn();
  function Host({ obey }: { obey: boolean }) {
    const [value, setValue] = useState<string | null>("a");
    return <List testID="l" items={ITEMS} value={value} onChange={(id) => { onChange(id); if (obey) setValue(id); }} />;
  }
  const view = await renderIn("light", <Host obey={false} />);
  expect(part("l-item-a")).toBeSelected();
  expect(part("l-item-b")).not.toBeSelected();
  await userEvent.press(part("l-item-b"));
  expect(onChange).toHaveBeenCalledWith("b");
  expect(part("l-item-a")).toBeSelected();
  await view.unmount();
  await renderIn("light", <Host obey />);
  await userEvent.press(part("l-item-b"));
  expect(part("l-item-b")).toBeSelected();
  expect(part("l-item-a")).not.toBeSelected();
});

test("renderRow replaces what is in the row, not the row", async () => {
  const onItemPress = jest.fn();
  await renderIn("light", <List testID="l" items={ITEMS} renderRow={(item, i) => <NativeText>{`${i}:${item.title}`}</NativeText>} onItemPress={onItemPress} />);
  expect(part("l-item-b")).toHaveTextContent("1:Bo");
  await userEvent.press(part("l-item-b"));
  expect(onItemPress).toHaveBeenCalledWith(ITEMS[1]);
});

test("empty: a default text, your text, or your element", async () => {
  let view = await renderIn("light", <List testID="l" items={[]} />);
  expect(part("l-empty")).toHaveTextContent("Nothing here yet");
  await view.unmount();
  view = await renderIn("light", <List testID="l" items={[]} emptyLabel="Nada" />);
  expect(part("l-empty")).toHaveTextContent("Nada");
  await view.unmount();
  await renderIn("light", <List testID="l" items={[]} empty={<NativeText>Add one</NativeText>} />);
  expect(part("l-empty")).toHaveTextContent("Add one");
});

test("loading with nothing yet says loading, never empty", async () => {
  await renderIn("light", <List testID="l" items={[]} loading loadingLabel="Cargando" />);
  expect(screen.getByRole("progressbar", { name: "Cargando", busy: true })).toBe(part("l-loading"));
  expect(maybePart("l-empty")).toBeNull();
});

test("loading more keeps the rows and shows a spinner after them", async () => {
  await renderIn("light", <List testID="l" items={ITEMS} loading />);
  expect(part("l-item-a")).toBeTruthy();
  expect(part("l-loading").props.accessibilityLabel).toBe("Loading");
});

test("refresh is controlled: refreshing in, onRefresh out", async () => {
  const onRefresh = jest.fn();
  const list = (refreshing: boolean) => <List testID="l" items={ITEMS} refreshing={refreshing} onRefresh={onRefresh} />;
  const view = await renderIn("light", list(false));
  const control = () => part("l").props.refreshControl.props;
  expect(control().refreshing).toBe(false);
  await act(async () => control().onRefresh());
  expect(onRefresh).toHaveBeenCalledTimes(1);
  await view.rerender(list(true));
  expect(control().refreshing).toBe(true);
});

test("no pull to refresh without onRefresh, and FlatList props pass through", async () => {
  const onScroll = jest.fn();
  await renderIn("light", <List testID="l" items={ITEMS} onScroll={onScroll} />);
  expect(part("l").props.refreshControl).toBeUndefined();
  await fireEvent.scroll(part("l"), { nativeEvent: { contentOffset: { y: 10 }, contentSize: { height: 100, width: 10 }, layoutMeasurement: { height: 50, width: 10 } } });
  expect(onScroll).toHaveBeenCalled();
});

test("rows are at least 44 high, can grow, and use the tokens", async () => {
  const view = await renderIn("light", <List testID="l" items={ITEMS} value="a" onChange={() => {}} />);
  expect(styleOf(part("l-item-a")).minHeight).toBeGreaterThanOrEqual(44);
  expect(styleOf(part("l-item-a")).height).toBeUndefined();
  expect(styleOf(part("l-item-a")).backgroundColor).toBe(LIGHT_COLORS["surface-muted"]);
  await view.unmount();
  await renderIn("dark", <List testID="l" items={ITEMS} value="a" onChange={() => {}} />);
  expect(styleOf(part("l-item-a")).backgroundColor).toBe(DARK_COLORS["surface-muted"]);
});

test.each(MODES)("%s text is readable, selected rows included", async (mode) => {
  await renderIn(mode, <List testID="l" items={ITEMS.map((i) => ({ ...i, disabled: false }))} value="a" onChange={() => {}} />);
  const all = textContrasts((mode === "light" ? LIGHT_COLORS : DARK_COLORS).surface);
  expect(all.map((t) => t.text)).toEqual(["Ann", "Admin", "3", "Bo", "Cy"]);
  for (const { text, ratio } of all) expect([text, ratio >= 4.5]).toEqual([text, true]);
});
