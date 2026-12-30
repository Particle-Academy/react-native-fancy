# Contributing to @particle-academy/react-native-fancy

Notes for anyone, human or agent, working ON this package's code. How to USE the package is in
[AGENTS.md](./AGENTS.md); what it is, is in [README.md](./README.md). `CLAUDE.md` is a symlink
to this file, so Claude Code reads these notes when it works in this repo.

**This file describes THIS REPO'S CODE and nothing else.**

## Layout

| file | what lives there |
|---|---|
| `src/theme/tokens.generated.ts` | The colours, written by `npm run theme`. Never edit it. |
| `src/theme/theme.ts` | `buildTheme` (defaults, overrides, aliases) and `textColor`, the one place a text colour is chosen. |
| `src/theme/ThemeProvider.tsx` | The provider and hooks. `OnMutedContext` says that a part sits on a `surface-muted` fill. |
| `src/components/TextField.tsx` | Everything `Input` and `Textarea` share. |
| `src/components/icons.ts` | The icon registry. No icon is imported here, or anywhere in `src`. |
| `src/utils.tsx` | `partId` (the testID suffixes), `textOr` (words become text), `TOUCH` (44). |
| `scripts/build-theme.mjs` | react-fancy's tokens to plain colours. |
| `scripts/bundle-check.mjs` | The packed file in an app of its own, bundled by Expo. |
| `tests/sabotage.mjs` | Breaks one thing at a time; the suite must notice each. |
| `compat/expo-57/` | The same manifest with Expo 57's versions, and its lock file. |
| `example/` | An app with every component. Not in the npm package. |

## Commands

```bash
npm ci
npm run lint          # tsc
npm test              # builds first: the packaging test reads dist/
npm run posttest      # dependency-tool contracts; npm test also runs this hook
npm run sabotage      # about 2 minutes
npm run theme         # after react-fancy's tokens change
node scripts/bundle-check.mjs <empty folder> [--expo-57]
```

For Expo 57, copy the repo elsewhere, put `compat/expo-57/package.json` and its lock file in the
root of the copy, then run the same commands. CI does this in its `expo-57` job.

## Invariants (each has a test)

1. **The theme is generated.** The token names and values come from the installed
   `@particle-academy/react-fancy`; what `--color-zinc-900` stands for comes from
   `tailwindcss/theme.css`, which npm installs as react-fancy's peer. The script reads it and
   nothing here uses Tailwind. A value the script cannot convert stops it.
2. **Text is at least 4.5:1 on what is really behind it**, in both modes, at rest and pressed.
   `textContrasts` in `tests/helpers.tsx` walks the rendered tree. Take text colours from
   `textColor`, not from `colors.error` or `colors["text-muted"]`: both are under 4.5:1 on
   `surface-muted` in light mode.
3. **Controlled.** No component keeps a value a person or an agent would want to read.
4. **All ways to close a Sheet end in the one `close` function**, which calls
   `onOpenChange(false)` once and changes nothing itself.
5. **Nothing that holds text has a fixed `height`.** Use `minHeight`. No `numberOfLines`, no
   `allowFontScaling={false}`. `Textarea` counts rows at the system text size.
6. **At least 44 points** for anything that can be pressed.
7. **`src` imports only `react`, `react-native` and `react-native-svg`.** An import of
   `lucide-react-native` would also break the Jest run of every app that uses this package,
   because Jest cannot read its ES modules. That is why the Sheet draws its own cross.
8. **Every word drawn or spoken is a prop** with an English default.
9. **`dist/` is committed** and must be the build of the commit. Run `npm run build` last.

## Traps

- `Animated` with the native driver is replaced by a stub in Jest, so tests see that an animation
  starts and ends, not the positions in between.
- Jest's React Native reports a system text size of 200%.
- `accessibilityViewIsModal` works on iOS only. On Android it is the native window of `Modal`
  that hides what is behind it. The tests check that both are used; only a phone shows the effect.
- `useReduceMotion` starts at `true` until the phone answers, so a sheet that is open on the
  very first render does not slide in.
- `react-dom` in `overrides` is there because react-fancy asks for it as a peer, and npm would
  otherwise pick a version that needs a newer React than Expo's. Keep it equal to `react`.
- When you change dependencies, change `compat/expo-57/package.json` too. A test compares them.

## Device tests

`.github/workflows/device.yml` packs this package, installs it in a copy of the example app
(`scripts/consumer-app.mjs`), builds that for release and works it. Screenshots and logs are the
run's artifacts `android` and `ios`. Look at them when you change how something looks: a check
only finds what it was written for.

- `device/android.mjs` uses adb alone, so it also runs against an emulator of your own:
  `node device/android.mjs <app.apk> <folder>`. It switches that emulator's dark mode, text size
  and animations, and puts them back.
- `device/ios/` is a UI test project of its own that starts the app by its bundle identifier.
  Type with its `type()` helper, and switch light and dark with `phone()`: on the runners a word
  in one `typeText` lost letters, and `XCUIDevice.appearance` changed nothing.
- They find parts by `testID`. The screens "Try it" and "A list" in `example/App.tsx` are theirs.
- No Maestro, Detox or Appium: they would be third-party code.
- **React Native's `Modal` takes every touch that no view inside it takes when it starts, and then
  does not ask those views again.** A gesture inside a sheet must claim its touch at the start.
  Jest cannot see this; `tests/sheet.test.tsx` imitates it.

## Development dependency overrides

The root, Expo 57 and private example manifests override inherited versions of
`css-select`, `css-what`, `domutils`, `glob`, `minimatch` and `parse5` to address
published advisories. The selector, parser and DOM helpers must be compatible as
a group. Parent-scoped overrides leave unaffected older glob and minimatch
branches alone without depending on npm's handling of a replaced child's version
selector. The fixed selector stack is ESM, so Jest transforms those real modules
through Expo's Babel pipeline. The SVG CSS adapter test checks this path;
it does not replace the dependencies with mocks.

`npm test` runs `scripts/check-dev-dependencies.mjs` afterward. It checks the
selector used by `react-native-svg`, Expo fingerprint's matcher, Jest's glob API
and a malformed-text regression in Jest's DOM environment. Keep the full native
suite, type check and separate packed-app bundle checks green on both Expo
versions when changing these overrides. If lifecycle hooks are disabled, build
before testing and run the dependency check explicitly.

These are repository development overrides, not runtime dependencies. npm does
not apply a dependency package's overrides to a consuming app. This package uses
only `Svg` and `Path` from `react-native-svg`; an app using its XML or CSS APIs
must assess and audit those APIs and its own resolved dependencies separately.
