import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm", "cjs"],
  dts: true,
  // A second copy of React breaks hooks; a second React Native or SVG module
  // registers its native views twice. All of them come from the app.
  external: [/^react($|[/])/, /^react-native($|[/])/, /^react-native-svg($|[/])/, /^lucide-react-native($|[/])/],
  treeshake: true,
  clean: true,
  sourcemap: true,
});
