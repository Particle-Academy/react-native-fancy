// Proves the packed tarball works in an app that is not this repo:
//
//   node scripts/bundle-check.mjs <empty folder> [--expo-57]
//
// Packs this package, installs the tarball into a copy of the example app without the
// example's Metro settings, and lets Expo bundle it for Android. That is JavaScript
// only: nothing native is built and nothing runs on a phone.
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, resolve, win32 } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const [folder, ...flags] = process.argv.slice(2);
if (!folder) {
  console.error("Usage: node scripts/bundle-check.mjs <empty folder> [--expo-57]");
  process.exit(2);
}
const app = resolve(folder);
mkdirSync(app, { recursive: true });
if (readdirSync(app).length > 0) {
  console.error(`${app} is not empty.`);
  process.exit(2);
}

function run(command, cwd) {
  console.log(`> ${command}`);
  const env = { ...process.env, CI: "1", EXPO_NO_TELEMETRY: "1" };
  const r = spawnSync(command, { cwd, shell: true, encoding: "utf8", env, maxBuffer: 1 << 26 });
  if (r.status !== 0) {
    console.error(r.stdout, r.stderr);
    process.exit(1);
  }
  return r.stdout;
}

const [packed] = Object.values(JSON.parse(run(`npm pack --json --ignore-scripts --pack-destination "${app}"`, root)));
const inTarball = packed.files.map((f) => f.path);
console.log(`${packed.filename}: ${packed.size} bytes packed, ${packed.unpackedSize} unpacked, ${inTarball.length} files`);

for (const file of ["App.tsx", "index.ts", "app.json"]) cpSync(join(root, "example", file), join(app, file));
const manifest = JSON.parse(readFileSync(join(root, "example/package.json"), "utf8"));
if (flags.includes("--expo-57")) {
  const { devDependencies } = JSON.parse(readFileSync(join(root, "compat/expo-57/package.json"), "utf8"));
  for (const name of Object.keys(manifest.dependencies)) manifest.dependencies[name] = devDependencies[name];
}
manifest.dependencies["@particle-academy/react-native-fancy"] = `file:./${packed.filename}`;
writeFileSync(join(app, "package.json"), JSON.stringify(manifest, null, 2));

run("npm install --no-audit --no-fund", app);
run("npx expo export --platform android --source-maps --max-workers 2 --output-dir out", app);

const files = readdirSync(join(app, "out"), { recursive: true }).map(String);
const mapFile = files.find((f) => f.endsWith(".map"));
const bundle = files.find((f) => /[.](hbc|js)$/.test(f));
if (!mapFile || !bundle) {
  console.error("Expo wrote no bundle or no source map:", files);
  process.exit(1);
}
const sources = JSON.parse(readFileSync(join(app, "out", mapFile), "utf8")).sources.map((s) => s.split(win32.sep).join("/"));
const ending = (part) => sources.filter((s) => s.endsWith(part)).length;
const icons = sources.filter((s) => /lucide-react-native[/]dist[/].*[/]icons[/]/.test(s)).length;
const DOCS = ["AGENTS.md", "README.md", "CHANGELOG.md", "LICENSE"];

const checks = [
  ["the tarball holds AGENTS.md, README.md, CHANGELOG.md and LICENSE", DOCS.every((f) => inTarball.includes(f))],
  [
    "the tarball holds nothing but those, package.json and dist",
    inTarball.every((f) => DOCS.includes(f) || f === "package.json" || f.startsWith("dist/")),
  ],
  [
    "Metro took this package once, as the ES module build",
    ending("react-native-fancy/dist/index.js") === 1 && ending("react-native-fancy/dist/index.cjs") === 0,
  ],
  ["one copy of React", ending("/react/index.js") === 1],
  ["one copy of React Native", ending("/react-native/index.js") === 1],
  ["one copy of react-native-svg", sources.filter((s) => /react-native-svg[/].*[/]ReactNativeSVG[.]/.test(s)).length === 1],
  ["only the 4 Lucide icons the app imports", icons === 4],
];
console.log(`${bundle}: ${statSync(join(app, "out", bundle)).size} bytes, ${sources.length} modules, ${icons} Lucide icons`);
let failed = 0;
for (const [name, ok] of checks) {
  console.log(`${ok ? "ok    " : "FAILED"} ${name}`);
  if (!ok) failed += 1;
}
if (failed) console.log(sources.filter((s) => /fancy|lucide|svg|react[/]index/.test(s)).slice(0, 60).join(String.fromCharCode(10)));
process.exit(failed ? 1 : 0);
