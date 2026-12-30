// Makes the example app as somebody else would have it: this package packed, and the
// tarball installed in an app of its own, without the example's Metro settings.
//
//   node scripts/consumer-app.mjs <empty folder>
//
// `bundle-check.mjs` bundles such an app; the device tests build it with Gradle and Xcode.
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));

export function run(command, cwd) {
  console.log(`> ${command}`);
  const env = { ...process.env, CI: "1", EXPO_NO_TELEMETRY: "1" };
  const r = spawnSync(command, { cwd, shell: true, encoding: "utf8", env, maxBuffer: 1 << 26 });
  if (r.status !== 0) {
    console.error(r.stdout, r.stderr);
    process.exit(1);
  }
  return r.stdout;
}

/** Fills the empty folder `app` and returns the paths in the tarball. */
export function makeApp(app, { expo57 = false } = {}) {
  mkdirSync(app, { recursive: true });
  if (readdirSync(app).length > 0) {
    console.error(`${app} is not empty.`);
    process.exit(2);
  }
  const [packed] = Object.values(JSON.parse(run(`npm pack --json --ignore-scripts --pack-destination "${app}"`, root)));
  const inTarball = packed.files.map((f) => f.path);
  console.log(`${packed.filename}: ${packed.size} bytes packed, ${packed.unpackedSize} unpacked, ${inTarball.length} files`);

  for (const file of ["App.tsx", "index.ts", "app.json"]) cpSync(join(root, "example", file), join(app, file));
  const manifest = JSON.parse(readFileSync(join(root, "example/package.json"), "utf8"));
  if (expo57) {
    const { devDependencies } = JSON.parse(readFileSync(join(root, "compat/expo-57/package.json"), "utf8"));
    for (const name of Object.keys(manifest.dependencies)) manifest.dependencies[name] = devDependencies[name];
  }
  manifest.dependencies["@particle-academy/react-native-fancy"] = `file:./${packed.filename}`;
  writeFileSync(join(app, "package.json"), JSON.stringify(manifest, null, 2));

  run("npm install --no-audit --no-fund", app);
  return inTarball;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [folder] = process.argv.slice(2);
  if (!folder) {
    console.error("Usage: node scripts/consumer-app.mjs <empty folder>");
    process.exit(2);
  }
  makeApp(resolve(folder));
}
