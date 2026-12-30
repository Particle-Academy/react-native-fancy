# Changelog

All notable changes to this project are documented here, in
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format.

**This package is pre-1.0, so breaking changes land in MINOR releases.** The
version number is not a stability promise until 1.0; read the entry.

## [Unreleased]

### Security

- Update the development and example lockfiles for inherited CSS selector, glob,
  path matcher and HTML parser advisories. Development-only overrides keep the
  fixed versions together; they do not change this package's peers or an app's
  dependency choices. Contributors should run `npm ci`. Apps must audit their own
  lockfiles, including their installed `react-native-svg`.

## [0.1.0] - 2026-12-30

First release. Tested in Node only (Expo 58 and Expo 57), and bundled for Android by Expo.
**Not run on a phone, in an emulator or on iOS.**

### Added

- `Text`, `Button`, `Input`, `Textarea`, `List`, `Card`, `Sheet` and `Icon` for React Native,
  with react-fancy's names and props where they make sense on a phone. AGENTS.md lists the
  differences.
- `ThemeProvider` and `useTheme`: light and dark from react-fancy's token names, following the
  phone's setting unless you fix it, with overrides per token.
- `registerIcons`, `registerIconSet`, `registerIconAddendum`, `configureIcons` and `resolveIcon`.
  You register the Lucide icons you use; the package imports none.
- An example app with every component in light and dark (in the repo, not in the npm package).

### Fixed

Before the release, found by running the example app on an Android emulator and an iPhone simulator:

- `Sheet`: a swipe down could be ignored. The part of it before React Native recognised the swipe
  was not counted, and on a busy phone that can be all of it.
- `Sheet`: `insets.bottom` no longer leaves a gap between the sheet and the keyboard.
- `Input` and `Textarea`: the part that takes a touch was 42 high at the sizes `xs`, `sm` and
  `md`. It is 44 now, and the box around it 46.
