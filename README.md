# @particle-academy/react-native-fancy

Fancy's basic components for React Native and Expo apps: `Text`, `Button`, `Input`,
`Textarea`, `List`, `Card`, `Sheet` and `Icon`, with light and dark built in. Names, props
and theme tokens are those of `@particle-academy/react-fancy`, the web package, wherever
they make sense on a phone.

Styles are plain React Native. There is no styling, gesture or animation library, and no
native code of its own.

<!-- fancy-agents-note:start -->
> **For agents.** How an agent installs and uses this package is in
> [AGENTS.md](https://github.com/Particle-Academy/react-native-fancy/blob/main/AGENTS.md).
> The catalog of the whole Fancy kit is the MCP server at `https://ui.particle.academy/mcp`
> (streamable HTTP, no API key; MCP id `fancy-ui`).
<!-- fancy-agents-note:end -->

## What has run where

| Where | State |
|---|---|
| Unit tests in Node (Jest) | Run, on Expo 58 and on Expo 57 |
| Expo's JavaScript bundle for Android, from the packed npm file | Built, on Expo 58 and on Expo 57 |
| Android emulator: Android 16 (API 36), Pixel 6 screen | The example app, built for release from the packed npm file, Expo 58. Works |
| iPhone simulator: iPhone 17, iOS 26.5 | The same app. Works |
| A real Android phone or iPhone | **Not tested** |
| TalkBack and VoiceOver | **Not tested.** Names, roles and states were read from the system's accessibility tree, not heard |
| Tablets, landscape, right-to-left, Expo 57 on an emulator or simulator | **Not tested** |

On the emulator and the simulator a script presses, types, scrolls, pulls to refresh, and opens
and closes the sheet in every way, in light and dark, with large text and with animations off.
It is in [`device/`](./device) and runs on every change to the components
([`device.yml`](./.github/workflows/device.yml)). It fails on a crash, on a touch target under
44 points, and when the keyboard covers the sheet's field.

## Install

```bash
npx expo install react-native-svg
npm install @particle-academy/react-native-fancy lucide-react-native
```

| | Expo 58 | Expo 57 |
|---|---|---|
| React Native | 0.88 | 0.86 |
| React | 19.3 | 19.2 |

`lucide-react-native` is optional: leave it out if you use no icons, or icons of your own.

## Use

```tsx
import { useState } from "react";
import { Button, Input, Sheet, ThemeProvider } from "@particle-academy/react-native-fancy";

export default function App() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  return (
    <ThemeProvider>
      <Button testID="edit" onPress={() => setOpen(true)}>Edit name</Button>
      <Sheet testID="editor" open={open} onOpenChange={setOpen}>
        <Sheet.Header>Your name</Sheet.Header>
        <Sheet.Body>
          <Input testID="name" label="Name" required value={name} onChange={setName} />
        </Sheet.Body>
        <Sheet.Footer>
          <Button color="info" onPress={() => setOpen(false)}>Done</Button>
        </Sheet.Footer>
      </Sheet>
    </ThemeProvider>
  );
}
```

Everything with a value is controlled: you keep `value` or `open`, the component asks for a
change through `onChange` or `onOpenChange`, and nothing changes until you do.

Every prop is listed in [AGENTS.md](./AGENTS.md). The [`example/`](https://github.com/Particle-Academy/react-native-fancy/tree/main/example)
app shows every component in light and dark.

## Icons

`<Icon name="arrow-right" />` finds an icon by its [Lucide](https://lucide.dev/icons) name,
as on the web. On the web a name you did not register is loaded when it is first used. A
phone app cannot do that, so here **you register the icons you use**, once, when the app starts:

```tsx
import ArrowRight from "lucide-react-native/icons/arrow-right";
import Bell from "lucide-react-native/icons/bell";
import { registerIcons } from "@particle-academy/react-native-fancy";

registerIcons({ ArrowRight, Bell });
```

Import each icon from its own path, as above. `import { Bell } from "lucide-react-native"`
puts the whole set in your app: the example's bundle went from 1.4 MB to 3.3 MB with that one line. This package itself imports no Lucide file at all. A
name that is not registered draws an empty box of the right size and, in development, a
warning that says what to import.

You can also skip the names: `<Icon><Bell size={20} color="#555555" /></Icon>`.

## Theme

`ThemeProvider` follows the phone's light or dark setting. `mode="light"` or `mode="dark"`
fixes it. Without a provider the components follow the phone with the kit's own colours.

```tsx
const tokens = {
  light: { surface: "#fffaf3", accent: "#7a3cff" },
  dark: { surface: "#14110c", accent: "#a98bff" },
  shape: { "radius-modal": 24 },
};

<ThemeProvider mode="system" tokens={tokens}>...</ThemeProvider>
```

Token names are react-fancy's (`--fancy-text-muted` on the web is `text-muted` here). Values
are plain colours, because React Native reads neither CSS variables nor `oklch`. A script
works the defaults out from react-fancy, and a test fails when they no longer match. In your
own components, read them with `useTheme()`.

The kit's own text colours are tested to reach 4.5:1 on the backgrounds the components put
them on, in both modes. Your overrides are not checked.

Some web tokens mean something else on a phone:

| Token | Here |
|---|---|
| `surface-hover` | No hover on a phone: the fill while a finger is down, and the `flat` card |
| `focus` | The border of the field being typed in. There is no focus ring |
| `accent` | The fill of an `active` Button and the text cursor. Phones have no `accent-color` |
| `text-faint` | Available, but no component writes text in it: it is under 4.5:1 |
| `modal-header-bg`, `modal-header-text`, `radius-modal` | The Sheet's header and top corners |

## Accessibility

- Buttons, fields, rows and the sheet's close button are at least 44 by 44 points.
- Text follows the system text size, and nothing around text has a fixed height.
- Disabled, busy and selected are announced. React Native has no "invalid" or "required"
  state, so those are words in the field's spoken name, and you can replace them.
- The sheet opens in a native window of its own, marked as modal. The Android back button
  and the iOS escape gesture ask to close it. With "reduce motion" on, it does not slide.
- Every word the package draws or speaks can be replaced through props. English is the default.

## Licence

MIT. See [LICENSE](./LICENSE).
