import { useState } from "react";
import { AccessibilityInfo, Animated, DeviceEventEmitter, Keyboard, Text as NativeText } from "react-native";
import { act, fireEvent, screen, userEvent } from "@testing-library/react-native";
import { Button, Sheet, type SheetProps } from "../src";
import { DARK_COLORS, LIGHT_COLORS } from "../src/theme/tokens.generated";
import { maybePart, part, renderIn, styleOf, walk } from "./helpers";

const reduceMotion = jest.mocked(AccessibilityInfo.isReduceMotionEnabled);
let onOpenChange: jest.Mock;

beforeEach(() => {
  jest.useFakeTimers();
  onOpenChange = jest.fn();
  reduceMotion.mockResolvedValue(true);
});
afterEach(() => jest.useRealTimers());

const sheet = (props: Partial<SheetProps> = {}) => (
  <Sheet testID="s" open onOpenChange={onOpenChange} {...props}>
    <Sheet.Header>Filters</Sheet.Header>
    <Sheet.Body>Body text</Sheet.Body>
    <Sheet.Footer><Button>Apply</Button></Sheet.Footer>
  </Sheet>
);

/**
 * One finger from y=0 to y=`dy` in `ms`, in `moves` events, through the steps of React
 * Native's responder system. On a busy phone the whole way can come in one event.
 *
 * Who does not take the touch when it starts does not get it later: React Native's Modal
 * takes every touch that is left, and a view inside the one that has the touch is not asked
 * again. Only a view around it is: with `fromChild`, a child has taken the touch.
 */
async function drag(testID: string, dy: number, ms: number, moves = 10, fromChild = false) {
  const props = part(testID).props;
  const touch = {
    touchActive: true, startPageX: 0, startPageY: 0, startTimeStamp: 1, previousPageX: 0, previousPageY: 0,
    previousTimeStamp: 1, currentPageX: 0, currentPageY: 0, currentTimeStamp: 1,
  };
  const event = (active = true) => ({
    nativeEvent: { touches: active ? [{}] : [] },
    touchHistory: { touchBank: [touch], numberActiveTouches: active ? 1 : 0, indexOfSingleActiveTouch: 0, mostRecentTimeStamp: touch.currentTimeStamp },
  });
  await act(async () => {
    props.onStartShouldSetResponderCapture(event());
    let taken = !fromChild && props.onStartShouldSetResponder(event());
    if (taken) props.onResponderGrant(event());
    for (let i = 1; i <= moves; i++) {
      touch.previousPageY = touch.currentPageY;
      touch.previousTimeStamp = touch.currentTimeStamp;
      touch.currentPageY = (dy * i) / moves;
      touch.currentTimeStamp = 1 + (ms * i) / moves;
      if (!taken && fromChild) {
        props.onMoveShouldSetResponderCapture(event());
        if (props.onMoveShouldSetResponder(event())) {
          taken = true;
          props.onResponderGrant(event());
        }
      }
      if (taken) props.onResponderMove(event());
    }
    touch.touchActive = false;
    if (taken) props.onResponderRelease(event(false));
  });
}

test("closed draws nothing; open draws title, body and footer", async () => {
  const view = await renderIn("light", sheet({ open: false }));
  expect(maybePart("s")).toBeNull();
  await view.rerender(sheet());
  expect(screen.getByRole("heading", { name: "Filters" })).toBe(part("s-title"));
  expect(part("s-body")).toHaveTextContent("Body text");
  expect(part("s-footer")).toBeTruthy();
});

describe("every way to close asks through onOpenChange(false) and nothing else", () => {
  const ways: Array<[string, () => Promise<unknown>]> = [
    ["the close button", () => userEvent.setup({ advanceTimers: jest.advanceTimersByTime }).press(screen.getByRole("button", { name: "Close" }))],
    ["the backdrop", () => fireEvent.press(part("s-backdrop"))],
    ["the Android back button", () => fireEvent(part("s-modal"), "requestClose")],
    ["the iOS escape gesture", () => fireEvent(part("s"), "accessibilityEscape")],
    ["a long swipe on the handle", () => drag("s-handle", 200, 400)],
    ["a short fast swipe on the header", () => drag("s-header", 40, 20)],
    ["a swipe the phone reports in one event", () => drag("s-header", 200, 300, 1)],
    ["a swipe that starts on the close button", () => drag("s-header", 130, 300, 10, true)],
    ["the same, reported in one event", () => drag("s-header", 130, 300, 1, true)],
  ];
  test.each(ways)("%s", async (_name, close) => {
    await renderIn("light", sheet());
    await close();
    expect(onOpenChange.mock.calls).toEqual([[false]]);
    // Controlled: this parent did not close it, so it is still open.
    expect(part("s-body")).toHaveTextContent("Body text");
  });
});

test("a small slow swipe, or one upwards, does not close", async () => {
  await renderIn("light", sheet());
  await drag("s-handle", 30, 600);
  await drag("s-handle", -300, 100);
  await drag("s-header", 4, 1, 1, true);
  expect(onOpenChange).not.toHaveBeenCalled();
});

test("dismissOnBackdrop and dismissOnSwipe turn those two off; back still asks", async () => {
  await renderIn("light", sheet({ dismissOnBackdrop: false, dismissOnSwipe: false }));
  await fireEvent.press(part("s-backdrop"));
  expect(maybePart("s-handle")).toBeNull();
  expect(part("s-header").props.onResponderRelease).toBeUndefined();
  expect(onOpenChange).not.toHaveBeenCalled();
  await fireEvent(part("s-modal"), "requestClose");
  expect(onOpenChange).toHaveBeenCalledTimes(1);
});

test("hides what is behind it: its own native window, marked modal; the backdrop is silent", async () => {
  await renderIn("light", <><NativeText>Behind</NativeText>{sheet()}</>);
  expect(part("s-modal").type).toBe("Modal");
  expect(part("s-modal").props.transparent).toBe(true);
  expect(part("s").props.accessibilityViewIsModal).toBe(true);
  expect(part("s").props.role).toBe("dialog");
  expect(screen.queryByTestId("s-backdrop")).toBeNull();
  expect(screen.queryByTestId("s-handle")).toBeNull();
});

test("the body scrolls, and shrinks so header and footer stay", async () => {
  await renderIn("light", sheet());
  expect(part("s-body").type).toBe("RCTScrollView");
  expect(styleOf(part("s-body")).flexShrink).toBe(1);
  expect(styleOf(part("s")).maxHeight).toBe("90%");
  expect(part("s-body").props.keyboardShouldPersistTaps).toBe("handled");
});

test("content without Sheet.Body scrolls too", async () => {
  await renderIn("light", <Sheet testID="s" open onOpenChange={onOpenChange}><Sheet.Header>T</Sheet.Header><NativeText>Loose</NativeText></Sheet>);
  expect(part("s-body").type).toBe("RCTScrollView");
  expect(part("s-body")).toHaveTextContent("Loose");
});

test("a body inside a component of yours does not scroll inside a second one", async () => {
  const Mine = () => <Sheet.Body>Mine</Sheet.Body>;
  await renderIn("light", <Sheet testID="s" open onOpenChange={onOpenChange}><Mine /></Sheet>);
  let scrollers = 0;
  walk((node) => { if (node.type === "RCTScrollView") scrollers += 1; }, "#ffffff");
  expect(scrollers).toBe(1);
  expect(part("s-body")).toHaveTextContent("Mine");
});

test("scroll={false} is for a list, which scrolls by itself", async () => {
  await renderIn("light", <Sheet testID="s" open onOpenChange={onOpenChange}><Sheet.Body scroll={false}>x</Sheet.Body></Sheet>);
  expect(part("s-body").type).toBe("View");
  expect(styleOf(part("s-body")).flexShrink).toBe(1);
});

test("stays above the keyboard", async () => {
  await renderIn("light", sheet());
  const frame = part("s-frame");
  await fireEvent(frame, "layout", { persist() {}, nativeEvent: { layout: { x: 0, y: 0, width: 400, height: 800 } } });
  expect(Keyboard).toBeTruthy();
  await act(async () => {
    DeviceEventEmitter.emit("keyboardWillShow", { duration: 0, easing: "keyboard", endCoordinates: { screenX: 0, screenY: 500, width: 400, height: 300 } });
  });
  expect(styleOf(part("s-frame")).paddingBottom).toBe(300);
  await act(async () => { DeviceEventEmitter.emit("keyboardWillHide", null); });
  expect(styleOf(part("s-frame")).paddingBottom).toBe(0);
});

describe("motion", () => {
  function Host() {
    const [open, setOpen] = useState(false);
    return <><Button testID="toggle" onPress={() => setOpen((o) => !o)}>T</Button>{sheet({ open })}</>;
  }
  const slide = () => styleOf(part("s")).transform.find((t: object) => "translateY" in t).translateY;

  test("reduce motion: there at once, gone at once", async () => {
    await renderIn("light", <Host />);
    await fireEvent.press(part("toggle"));
    expect(slide()).toBe(0);
    await fireEvent.press(part("toggle"));
    expect(maybePart("s")).toBeNull();
  });

  test("otherwise it slides in, and stays drawn until it has slid out", async () => {
    reduceMotion.mockResolvedValue(false);
    const timing = jest.spyOn(Animated, "timing");
    await renderIn("light", <Host />);
    await fireEvent.press(part("toggle"));
    expect(slide()).toBeGreaterThan(0);
    expect(timing.mock.calls.map(([, config]) => config)).toEqual([expect.objectContaining({ toValue: 1, duration: 250 })]);
    await act(async () => { jest.advanceTimersByTime(1000); });
    await fireEvent.press(part("toggle"));
    expect(maybePart("s")).not.toBeNull();
    expect(part("s-frame").props.pointerEvents).toBe("none");
    await act(async () => { jest.advanceTimersByTime(1000); });
    expect(maybePart("s")).toBeNull();
  });
});

test("the close button is 44x44, its word can be replaced, and it can be left out", async () => {
  const header = (props: object) => <Sheet testID="s" open onOpenChange={onOpenChange}><Sheet.Header {...props}>T</Sheet.Header></Sheet>;
  const view = await renderIn("light", header({ closeLabel: "Cerrar" }));
  expect(screen.getByRole("button", { name: "Cerrar" })).toBe(part("s-close"));
  expect(styleOf(part("s-close"))).toMatchObject({ minWidth: 44, minHeight: 44 });
  await view.rerender(header({ closable: false }));
  expect(maybePart("s-close")).toBeNull();
});

test("safe areas you pass keep the content clear of the phone's edges", async () => {
  await renderIn("light", sheet({ insets: { top: 50, bottom: 34 } }));
  expect(styleOf(part("s")).paddingBottom).toBe(34);
  // The keyboard covers that edge, so above it the space would be a gap.
  await act(async () => { DeviceEventEmitter.emit("keyboardWillShow", { endCoordinates: { screenY: 500, height: 300 } }); });
  expect(styleOf(part("s")).paddingBottom).toBe(0);
  await act(async () => { DeviceEventEmitter.emit("keyboardWillHide", null); });
  expect(styleOf(part("s")).paddingBottom).toBe(34);
  expect(styleOf(part("s-frame").children[0] as never).paddingTop).toBe(50);
});

test.each([["sm", "25%"], ["md", "50%"], ["lg", "75%"], ["xl", "90%"], ["full", "100%"]] as const)("size %s is at least %s of the screen", async (size, share) => {
  await renderIn("light", sheet({ size }));
  expect(styleOf(part("s")).minHeight).toBe(share);
});

test("light and dark, and the web's modal tokens", async () => {
  const view = await renderIn("light", sheet());
  expect(styleOf(part("s"))).toMatchObject({ backgroundColor: LIGHT_COLORS.surface, borderTopStartRadius: 16 });
  await view.unmount();
  await renderIn("dark", sheet(), { shape: { "radius-modal": 4 }, dark: { "modal-header-bg": "#222222" } });
  expect(styleOf(part("s"))).toMatchObject({ backgroundColor: DARK_COLORS.surface, borderTopStartRadius: 4 });
  expect(styleOf(part("s-header")).backgroundColor).toBe("#222222");
});
