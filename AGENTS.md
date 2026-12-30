# Using @particle-academy/react-native-fancy: guide for agents

How an agent installs and uses this package in a React Native or Expo app. What the package
is, is in [README.md](./README.md). Notes for working ON this repo's code are in
[CONTRIBUTING.md](https://github.com/Particle-Academy/react-native-fancy/blob/main/CONTRIBUTING.md).

**What has run where:** unit tests in Node and Expo's JavaScript bundle for Android, both on
Expo 58 and Expo 57. The example app, built for release on Expo 58, on an Android 16 (API 36)
emulator and on an iPhone 17 simulator with iOS 26.5. It has **not** run on a real phone, on a
tablet or in landscape, and nobody has used it with TalkBack or VoiceOver. Do not tell a user
that it has; check on their device.

## Install

```bash
npx expo install react-native-svg
npm install @particle-academy/react-native-fancy lucide-react-native
```

- **Peers:** `react ^19.2.0`, `react-native >=0.86.0 <1.0.0`, `react-native-svg >=15.15.0 <16`.
  Optional: `lucide-react-native >=1.96.0 <2`, for icons.
- **Tested with** Expo 58 (React Native 0.88.2, React 19.3.0) and Expo 57 (React Native
  0.86.3, React 19.2.3).
- This is for native apps. For a web app use `@particle-academy/react-fancy`.

## Find it on the Fancy MCP server

The kit's catalog server is `https://ui.particle.academy/mcp` (streamable HTTP, no API key;
MCP id `fancy-ui`). Look packages up there with `search-components`.

## Components

Everything not listed as controlled has no state of its own that you need to read.

| Component | Props of its own |
|---|---|
| `ThemeProvider` | `mode` (`"system"` default, `"light"`, `"dark"`), `tokens` |
| `Text` | `size` (`xs` `sm` `md` `lg`), `weight` (`normal` `medium` `semibold` `bold`), `color` (`default` `muted` `accent` `danger` `success`), and every React Native `Text` prop |
| `Icon` | `name`, `size` (`xs` to `xl`: 12, 16, 20, 24, 32), `color`, `iconSet`, `accessibilityLabel`, `children`, `style`, `testID` |
| `Button` | `variant` (`default` `circle` `ghost`), `color` (`accent` `info` `success` `warning` `danger`), `size` (`xs` to `xl`), `active`, `checked`, `warn`, `icon`, `iconTrailing`, `loading`, `disabled`, `onPress`, and every `Pressable` prop |
| `Input` | `value`, `onChange(text)`, `type` (`text` `email` `password` `number` `tel` `url` `search`), `leading`, `trailing`, and the field props |
| `Textarea` | `value`, `onChange(text)`, `minRows` (3), `maxRows`, `autoResize` (`true`), and the field props |
| `Card` | `variant` (`outlined` `elevated` `flat` `muted`), `size` (`xs` to `lg`), `padding` (`none`, `xs` to `lg`), `sections` (`divided` `plain` `banded`), `onPress`, `disabled`, `accessibilityLabel`, `accessibilityHint` |
| `Card.Header`, `Card.Footer` | `heading`, `description`, `actions`, or `children` instead of those |
| `Card.Body` | `children` |
| `List` | `items`, `renderRow(item, index)`, `value` + `onChange(id)`, `onItemPress(item)`, `loading`, `loadingLabel`, `empty`, `emptyLabel`, `refreshing` + `onRefresh`, `header`, `footer`, and the other `FlatList` props |
| `Sheet` | `open` + `onOpenChange(open)`, `size` (`auto` `sm` `md` `lg` `xl` `full`), `dismissOnBackdrop`, `dismissOnSwipe`, `insets`, `accessibilityLabel` |
| `Sheet.Header` | `children` (the title), `closable`, `closeLabel` |
| `Sheet.Body` | `children`, `scroll` (`true`) |
| `Sheet.Footer` | `children` |

**Field props** of `Input` and `Textarea`: `label`, `labelHidden`, `description`, `error`,
`invalid`, `required`, `disabled`, `size`, `requiredLabel`, `invalidLabel`, `style` (the whole
field), `inputStyle` (the text), and every React Native `TextInput` prop that these do not replace.

**A list item is plain data:** `{ id, title, meta?, value?, icon?, disabled?, accessibilityLabel? }`.

**Functions:** `useTheme()` returns `{ mode, colors, palette, shape, overridden }`.
`registerIcons`, `registerIconSet`, `registerIconAddendum`, `configureIcons` and
`resolveIcon` work as in react-fancy.

## Handles

`testID` lands on the part a person uses. Its parts get the same id with a suffix. Without a
`testID` the parts have none.

| Component | `testID` is on | Suffixes |
|---|---|---|
| `Button` | the button | `-label` (when it is words), `-icon`, `-icon-trailing`, `-spinner` |
| `Input`, `Textarea` | the text input | `-field`, `-label`, `-control`, `-leading`, `-trailing`, `-description`, `-error` |
| `Card` | the card | `-header`, `-body`, `-footer`; under a header or footer `-heading`, `-description`, `-actions` (for example `invoice-header-heading`) |
| `List` | the list | `-item-<id>`, `-empty`, `-loading` |
| `Sheet` | the panel | `-modal`, `-backdrop`, `-frame`, `-handle`, `-header`, `-title`, `-close`, `-body`, `-footer` |

## Traps

- **Controlled means controlled.** `Input` without a new `value` snaps back; a `Sheet` whose
  `onOpenChange` does nothing stays open, also after a swipe.
- **Icons must be registered**, or you see an empty box. Import each from
  `lucide-react-native/icons/<name>`, never from `lucide-react-native` itself.
- **A button without words needs an `accessibilityLabel`** (`variant="circle"`, or an icon alone).
- **`onChange` gets the text, not an event.** `onValueChange` is the same call under the web's name.
- **`Sheet.Header`, `Sheet.Body` and `Sheet.Footer` go directly inside `Sheet`.** Wrapped in a
  component of yours they still work, but the header and footer then scroll with the content.
- **A `List` inside a sheet:** use `<Sheet.Body scroll={false}>`, because the list scrolls by itself.
- **Safe areas are yours to pass.** The package has no safe-area library. With one in your app:
  `<Sheet insets={useSafeAreaInsets()}>`. Without it, the footer can sit under the home indicator.
- **A `Card` with `onPress` is one button.** On iOS a button inside it cannot be reached with
  VoiceOver. Use `onItemPress` on a `List`, or a card without `onPress`, when it holds controls.
- **Keep `tokens` stable** (outside the component or in `useMemo`), or every render builds a new theme.
- **A nested `ThemeProvider` starts from the kit's colours**, not from the provider above it.
- **Token values must be React Native colours.** `oklch()` and `var()` do not work.
- **Jest cannot read Lucide's ES modules.** In an app that tests with `jest-expo`, add:

  ```js
  moduleNameMapper: {
    "^lucide-react-native/icons/(.*)$": "<rootDir>/node_modules/lucide-react-native/dist/cjs/icons/$1.js",
  }
  ```

## Different from react-fancy

- `Sheet` is new. The web's nearest is `<Drawer side="bottom">`, with `onClose` instead of
  `onOpenChange`. Header, Body, Footer, `closable`, `closeLabel` and `dismissOnBackdrop` are the same.
- `onPress` instead of `onClick`, `testID` instead of `data-*`, `style` instead of `className`.
- `Button` colours are the five meanings only, not the hues (`rose`, `teal`), and `active` and
  `checked` are announced as selected. No `href`, `alert`, `badge`, `avatar`, `emoji` or `iconPlace`.
- Every `Button` and field is at least 44 high, so `xs`, `sm` and `md` differ in text and padding only.
- `Text` has no `as`; use `role="heading"`.
- `Input` has no `prefix`, `suffix`, `reveal`, `dirty`, `mode` or paste pills.
- `Textarea` grows by default: a phone has no handle to drag.
- `Card` has no `Media`, `Bleed`, `soft`, `highlight` or `dividerInset`. `interactive` is `onPress`.
- `List` takes `items` and `renderRow` from `VirtualList`, and `title`, `meta` and `value` from `IndexList`.
- `Icon` never loads an unregistered name, and takes a `color`: a phone has no `currentColor`.
- Not here yet: Toast, Badge, Avatar, Tabs, and the chat components.
