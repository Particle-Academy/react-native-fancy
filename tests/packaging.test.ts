import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(__dirname, "..");
const read = (file: string) => readFileSync(join(root, file), "utf8");
const manifest = JSON.parse(read("package.json"));
const expo57 = JSON.parse(read("compat/expo-57/package.json"));

test.each(["dist/index.js", "dist/index.cjs"])("%s bundles no framework: everything outside comes from the app", (file) => {
  const code = read(file);
  const outside = [...code.matchAll(/(?:^import .* from |require[(])['"]([^'"]+)['"]/gm)].map((m) => m[1]);
  expect([...new Set(outside)].sort()).toEqual(["react", "react-native", "react-native-svg", "react/jsx-runtime"]);
});

test("every file `exports` names is there, with types for both module systems", () => {
  const { import: esm, require: cjs } = manifest.exports["."];
  for (const file of [esm.types, esm.default, cjs.types, cjs.default, manifest.main, manifest.module, manifest.types]) {
    expect([file, existsSync(join(root, file))]).toEqual([file, true]);
  }
});

test("the npm package holds the usage guide and not the example", () => {
  expect(manifest.files).toContain("AGENTS.md");
  expect(manifest.files.join(" ")).not.toContain("example");
});

test("what the app provides is a peer, and only the icon set is optional", () => {
  expect(manifest.dependencies).toBeUndefined();
  expect(Object.keys(manifest.peerDependencies).sort()).toEqual(["lucide-react-native", "react", "react-native", "react-native-svg"]);
  expect(manifest.peerDependenciesMeta).toEqual({ "lucide-react-native": { optional: true } });
});

test("the Expo 57 manifest differs from this one in versions only", () => {
  const { devDependencies: here, overrides: a, ...rest } = manifest;
  const { devDependencies: there, overrides: b, ...rest57 } = expo57;
  expect(rest57).toEqual(rest);
  expect(Object.keys(there)).toEqual(Object.keys(here));
  expect(Object.keys(a)).toEqual(Object.keys(b));
  expect(there.expo).toMatch(/^~57[.]/);
});
