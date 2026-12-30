// Exercise the tools behind development-only dependency overrides. This script
// and its fixture are not part of the published package.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const require = createRequire(join(root, "package.json"));
const fromSvg = createRequire(require.resolve("react-native-svg"));
const select = fromSvg("css-select");
const svg = { type: "tag", name: "svg", attribs: {}, children: [], parent: null };
const group = { type: "tag", name: "g", attribs: {}, children: [], parent: svg };
const path = { type: "tag", name: "path", attribs: { class: "accent", "data-state": "ready" }, children: [], parent: group };
svg.children.push(group);
group.children.push(path);
assert.deepEqual(select.selectAll('svg > g > path.accent[data-state="ready"]', [svg]), [path]);
assert.deepEqual(select.selectAll("g > path.missing", [svg]), []);
console.log("ok: react-native-svg's selector, parser and DOM adapter work together");

const fromFingerprint = createRequire(require.resolve("@expo/fingerprint"));
const { minimatch } = fromFingerprint("minimatch");
assert.equal(minimatch("src/Button.tsx", "src/**/*.tsx"), true);
assert.equal(minimatch("src/Button.tsx", "tests/**/*.tsx"), false);
console.log("ok: Expo fingerprint's path matcher");

const fromJest = createRequire(require.resolve("@jest/reporters"));
const glob = fromJest("glob");
const sync = glob.globSync ?? glob.sync;
assert.equal(typeof sync, "function");
assert.deepEqual(sync("*.case.cjs", { cwd: join(root, "tests/fixtures") }), ["dom-environment.case.cjs"]);
console.log("ok: Jest's installed glob API");

// The React Native preset deliberately owns `window`; combining that preset
// with jsdom is invalid. Exercise Jest's separate DOM environment on its own.
const temporary = mkdtempSync(join(tmpdir(), "native-fancy-dev-checks-"));
try {
  const output = join(temporary, "jest.json");
  const config = {
    rootDir: root,
    testEnvironment: require.resolve("jest-environment-jsdom"),
    testMatch: [join(root, "tests/fixtures/dom-environment.case.cjs").split(sep).join("/")],
    modulePathIgnorePatterns: ["<rootDir>/example/", "<rootDir>/compat/"],
    transform: {},
    cacheDirectory: join(temporary, "cache"),
  };
  const result = spawnSync(process.execPath, [require.resolve("jest/bin/jest"),
    "--config", JSON.stringify(config), "--runInBand", "--json", "--outputFile", output],
  { cwd: root, env: process.env, stdio: "inherit" });
  if (result.error) throw result.error;
  const report = JSON.parse(readFileSync(output, "utf8"));
  console.log(JSON.stringify({ tool: "dev-dependency-contracts", dom: {
    tests: report.numTotalTests, passed: report.numPassedTests, failed: report.numFailedTests,
  } }));
  assert.equal(report.numTotalTests, 1, "The parser regression must run");
  assert.equal(result.status, 0, "The installed Jest DOM environment must pass");
  assert.equal(report.numPassedTests, 1);
} finally {
  const actual = realpathSync(temporary);
  const parent = realpathSync(tmpdir());
  const child = relative(parent, actual);
  assert.ok(!child.startsWith("..") && dirname(actual) === parent && child.startsWith("native-fancy-dev-checks-"));
  rmSync(actual, { recursive: true, force: true });
}
