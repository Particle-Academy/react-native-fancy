# Changelog

All notable changes to this project are documented here, in
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format.

**This package is pre-1.0, so breaking changes land in MINOR releases.** The
version number is not a stability promise until 1.0; read the entry.

## [Unreleased]

### Security

- Update inherited glob in Jest and coverage tools to a fixed release.
  Expo tools and the older Expo 57 compatibility install keep their existing
  dependency versions. Published runtime dependencies are unchanged.
  **Consumer action:** none; contributors should run `npm ci` after updating.

### Security

- Update the development and example lockfiles for inherited CSS selector, glob,
  path matcher and HTML parser advisories. Development-only overrides keep the
  fixed versions together; they do not change this package's peers or an app's
  dependency choices. Contributors should run `npm ci`. Apps must audit their own
  lockfiles, including their installed `react-native-svg`.

## [0.1.0] - 2026-12-30

First release. Tested in Node and bundled for Android on Expo 58 and Expo 57, and worked by a
script on an Android 16 emulator and an iPhone 17 simulator (iOS 26.5) on Expo 58.
**Not run on a real phone, and not used with TalkBack or VoiceOver.**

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

- `Sheet`: a swipe down on the handle or the header did nothing on a phone. React Native's `Modal`
  took the touch first.
- `Sheet`: `insets.bottom` no longer leaves a gap between the sheet and the keyboard.
- `Input` and `Textarea`: the part that takes a touch was 42 high at the sizes `xs`, `sm` and
  `md`. It is 44 now, and the box around it 46.
