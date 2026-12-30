// Works the installed example app on a running Android emulator, with adb alone:
//
//   node device/android.mjs <app.apk> <folder for screenshots and logs>
//
// Every check starts the app afresh, so one failure does not cause the next.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const APP = "com.particleacademy.reactnativefancyexample";
const [apk, out] = process.argv.slice(2);
if (!apk || !out) {
  console.error("Usage: node device/android.mjs <app.apk> <output folder>");
  process.exit(2);
}
mkdirSync(out, { recursive: true });

const adbRaw = (...args) => execFileSync("adb", args, { maxBuffer: 1 << 28, timeout: 180_000, stdio: ["ignore", "pipe", "pipe"] });
const adb = (...args) => adbRaw(...args).toString("utf8");
const sh = (command) => adb("shell", command);
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

function must(ok, message) {
  if (!ok) throw new Error(message);
}

// ---- What is on the screen -------------------------------------------------

const ENTITY = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&apos;": "'" };
const plain = (s) => s.replace(/&(amp|lt|gt|quot|apos);/g, (e) => ENTITY[e]).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));

/** The accessibility tree of the window in front, as a flat list with parents. */
function parse(xml) {
  const nodes = [];
  const stack = [];
  for (const [tag, close, attributes, empty] of xml.matchAll(/<(\/?)node\b((?:[^>"]|"[^"]*")*?)(\/?)>/g)) {
    if (close) {
      stack.pop();
      continue;
    }
    const a = Object.fromEntries([...attributes.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, plain(v)]));
    const [left, top, right, bottom] = (a.bounds.match(/-?\d+/g) ?? []).map(Number);
    must(bottom !== undefined, `A node without bounds: ${tag}`);
    const node = {
      id: a["resource-id"].replace(/^.*:id\//, ""), role: a.class.replace(/^.*\./, ""), text: a.text, desc: a["content-desc"],
      enabled: a.enabled === "true", selected: a.selected === "true", clickable: a.clickable === "true",
      left, top, right, bottom, width: right - left, height: bottom - top, parent: stack.at(-1) ?? null, children: [],
    };
    node.parent?.children.push(node);
    nodes.push(node);
    if (!empty) stack.push(node);
  }
  return nodes;
}

let lastDump = "";
async function dump() {
  for (let i = 0; ; i++) {
    try {
      sh("rm -f /sdcard/w.xml; uiautomator dump /sdcard/w.xml");
      lastDump = adbRaw("exec-out", "cat /sdcard/w.xml").toString("utf8");
      must(lastDump.includes("</hierarchy>"), "The dump is not whole");
      return parse(lastDump);
    } catch (error) {
      if (i === 4) throw error;
      await sleep(700);
    }
  }
}

const words = (node) => [node.desc, node.text, ...node.children.map(words)].filter(Boolean).join(" ");
const byId = (nodes, id) => nodes.find((n) => n.id === id);

/** Waits until `test(nodes)` gives something, and returns that. */
async function until(what, test, ms = 15_000) {
  const end = Date.now() + ms;
  for (;;) {
    const found = test(await dump());
    if (found) return found;
    must(Date.now() < end, `Did not happen: ${what}`);
    await sleep(300);
  }
}
const see = (id) => until(`"${id}" on the screen`, (nodes) => byId(nodes, id));
const says = (id, text) => until(`"${id}" says "${text}"`, (nodes) => {
  const n = byId(nodes, id);
  return n && words(n).includes(text) && n;
});
const gone = (id) => until(`"${id}" gone`, (nodes) => !byId(nodes, id));

// ---- A finger --------------------------------------------------------------

const at = (x, y) => sh(`input tap ${Math.round(x)} ${Math.round(y)}`);
const press = (n) => at((n.left + n.right) / 2, (n.top + n.bottom) / 2);
const swipe = (x, y1, y2, ms) => sh(`input swipe ${Math.round(x)} ${Math.round(y1)} ${Math.round(x)} ${Math.round(y2)} ${ms}`);
const back = () => sh("input keyevent KEYCODE_BACK");

const [screenW, screenH] = sh("wm size").match(/(\d+)x(\d+)\s*$/m).slice(1).map(Number);
const dp = Number(sh("wm density").match(/(\d+)\s*$/m)[1]) / 160;

/** Top of the keyboard in pixels, or null while it is away. */
function keyboardTop() {
  const line = sh("dumpsys window").split("\n").find((l) => /InsetsSource.*type=ime\b.*visible=true/.test(l));
  const frame = line?.match(/frame=\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]/)?.slice(1).map(Number);
  return frame && frame[3] > frame[1] ? frame[1] : null;
}
async function keyboard(up) {
  for (let i = 0; i < 30; i++) {
    const top = keyboardTop();
    if ((top !== null) === up) {
      await sleep(600); // It slides.
      return keyboardTop();
    }
    await sleep(300);
  }
  throw new Error(up ? "The keyboard did not come up" : "The keyboard did not go away");
}

// ---- Pixels ----------------------------------------------------------------

function pixels() {
  const raw = adbRaw("exec-out", "screencap");
  const width = raw.readUInt32LE(0);
  const height = raw.readUInt32LE(4);
  const data = raw.subarray(raw.length - width * height * 4);
  return { width, height, at: (x, y) => [...data.subarray((Math.round(y) * width + Math.round(x)) * 4).subarray(0, 3)] };
}
const luminance = (rgb) => {
  const [r, g, b] = rgb.map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** Contrast between the fill of a box (its commonest colour) and the colour furthest from it. */
function contrast(image, n) {
  const count = new Map();
  for (let y = n.top + 4; y < n.bottom - 4; y++) for (let x = n.left + 4; x < n.right - 4; x++) {
    const key = image.at(x, y).join();
    count.set(key, (count.get(key) ?? 0) + 1);
  }
  const colours = [...count].sort((a, b) => b[1] - a[1]).map(([key]) => luminance(key.split(",").map(Number)));
  return Math.max(...colours.map((l) => (Math.max(l, colours[0]) + 0.05) / (Math.min(l, colours[0]) + 0.05)));
}

function shot(name) {
  writeFileSync(join(out, `${name}.png`), adbRaw("exec-out", "screencap", "-p"));
}

// ---- The app ---------------------------------------------------------------

const pid = () => {
  try {
    return sh(`pidof ${APP}`).trim();
  } catch {
    return "";
  }
};
async function start(screen) {
  sh(`am force-stop ${APP}`);
  sh(`am start -W -n ${APP}/.MainActivity`);
  await until("the first screen", (nodes) => byId(nodes, "press"), 60_000);
  if (screen) {
    press(await see(`screen-${screen}`));
    await until(`screen ${screen}`, (nodes) => byId(nodes, `screen-${screen}`)?.selected && !byId(nodes, "press"));
  }
}
async function openSheet() {
  press(await see("open-sheet"));
  const sheet = await see("sheet");
  await sleep(500); // It slides, and the tree has its place before the end of that.
  return sheet.id && see("sheet");
}
/** The page behind takes a press: no invisible layer was left over it. */
async function pageAnswers() {
  await gone("sheet");
  const before = Number(words(await see("presses")).match(/\d+/)[0]);
  press(await see("press"));
  await says("presses", `Pressed ${before + 1} times`);
}

const TOUCH = 44;
/** Every control in `nodes` that is not cut off by the edge of what scrolls. */
function targets(nodes) {
  const cut = (n) => {
    for (let p = n.parent; p; p = p.parent) {
      if (/ScrollView|ListView|RecyclerView/.test(p.role) && (n.top <= p.top || n.bottom >= p.bottom)) return true;
    }
    return false;
  };
  return nodes.filter((n) => (n.clickable || n.role === "EditText") && (n.id || n.desc) && n.id !== "sheet-backdrop" && !cut(n));
}
function bigEnough(nodes, atLeast) {
  const found = targets(nodes);
  must(found.length >= atLeast, `Only ${found.length} touch targets found, expected ${atLeast}`);
  const small = found.filter((n) => n.width / dp < TOUCH - 0.5 || n.height / dp < TOUCH - 0.5);
  must(small.length === 0, `Under ${TOUCH} dp: ${small.map((n) => `${n.id || n.desc} ${(n.width / dp).toFixed(1)} x ${(n.height / dp).toFixed(1)}`).join(", ")}`);
  return found.length;
}

const results = [];
async function check(name, body) {
  const file = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  try {
    const note = await body();
    const alive = pid();
    must(alive, "The app is not running any more");
    results.push(true);
    console.log(`ok      ${name}${note ? ` (${note})` : ""}`);
  } catch (error) {
    results.push(false);
    console.log(`FAILED  ${name}: ${error.message}`);
    try {
      shot(`failed-${file}`);
      writeFileSync(join(out, `failed-${file}.xml`), lastDump);
    } catch { /* The first error is the one to read. */ }
  }
}

// ---- The checks ------------------------------------------------------------

adb("install", "-r", apk);
sh("settings put secure show_ime_with_hard_keyboard 1");
sh("cmd uimode night no");
sh("settings put system font_scale 1.0");
for (const s of ["window_animation_scale", "transition_animation_scale", "animator_duration_scale"]) sh(`settings put global ${s} 1`);
adb("logcat", "-c");
console.log(`Android ${sh("getprop ro.build.version.release").trim()}, API ${sh("getprop ro.build.version.sdk").trim()}, ${screenW} x ${screenH} px, ${dp} px per dp`);

const normalHeight = {};

await check("The app starts", async () => {
  await start();
  const nodes = await see("presses") && await dump();
  for (const id of ["mode", "presses", "press-label", "off-label", "name-label", "note-label"]) {
    const n = byId(nodes, id);
    must(n, `No "${id}"`);
    normalHeight[id] = n.height;
  }
  normalHeight.name = byId(nodes, "name").height;
  shot("try-light");
});

await check("A Button takes a press, a disabled one does not", async () => {
  await start();
  press(await see("press"));
  await says("presses", "Pressed 1 times");
  press(await see("off"));
  press(await see("press"));
  await says("presses", "Pressed 2 times");
});

await check("Names, roles and states are in the tree", async () => {
  await start();
  const nodes = await dump();
  const button = byId(nodes, "press");
  must(button.role === "Button" && button.enabled && button.clickable, `press is ${button.role}, enabled ${button.enabled}`);
  must(words(button).includes("Press me"), `press is called "${words(button)}"`);
  must(byId(nodes, "off").role === "Button" && !byId(nodes, "off").enabled, "The disabled Button is not announced as disabled");
  must(byId(nodes, "screen-try").selected && !byId(nodes, "screen-rows").selected, "The active Button is not announced as selected");
  const field = byId(nodes, "name");
  must(field.role === "EditText", `name is ${field.role}`);
  must(/Name, required/.test(words(field)), `name is called "${words(field)}"`);
  await openSheet();
  const x = await see("sheet-close");
  must(x.role === "Button" && words(x) === "Close", `The close button is ${x.role} "${words(x)}"`);
});

await check("Typing in Input and Textarea", async () => {
  await start();
  press(await see("name"));
  must(await keyboard(true) < screenH, "No keyboard");
  sh("input text Ada");
  await says("name", "Ada");
  sh("input text 7");
  await says("name-error", "A name has no digits");
  must(/invalid/.test(words(await see("name"))), "The field in error is not announced as invalid");
  shot("input-error");
  sh("input keyevent KEYCODE_DEL");
  await gone("name-error");
  back();
  await keyboard(false);
  const empty = await see("note");
  press(empty);
  await keyboard(true);
  sh("input text one");
  for (const word of ["two", "three", "four", "five"]) {
    sh("input keyevent KEYCODE_ENTER");
    sh(`input text ${word}`);
  }
  await until("five lines in the Textarea", (nodes) => byId(nodes, "note")?.text === "one\ntwo\nthree\nfour\nfive");
  shot("textarea");
  back();
  await keyboard(false);
  const full = await see("note");
  must(full.height > empty.height, `The Textarea did not grow: ${empty.height} to ${full.height} px`);
  return `Textarea ${Math.round(empty.height / dp)} to ${Math.round(full.height / dp)} dp`;
});

await check("List: select, scroll, pull to refresh", async () => {
  await start("rows");
  must((await see("rows-item-1")).selected, "Row 1 is not selected at the start");
  press(await see("rows-item-2"));
  await until("row 2 selected and row 1 not", (n) => byId(n, "rows-item-2")?.selected && !byId(n, "rows-item-1")?.selected);
  must(!byId(await dump(), "rows-item-3").enabled, "The disabled row is not announced as disabled");
  press(await see("rows-item-3"));
  await sleep(300);
  must((await see("rows-item-2")).selected && !byId(await dump(), "rows-item-3").selected, "A disabled row was selected");
  shot("list");
  bigEnough(await dump(), 8);

  const x = screenW / 2;
  for (let i = 0; i < 12 && !byId(await dump(), "rows-item-40"); i++) swipe(x, screenH * 0.8, screenH * 0.3, 250);
  await sleep(800);
  swipe(x, screenH * 0.8, screenH * 0.3, 250);
  await sleep(800);
  const last = await see("rows-item-40");
  must(last.bottom <= screenH - 24 * dp, "The last row is under the navigation bar");
  press(last);
  await until("row 40 selected", (n) => byId(n, "rows-item-40")?.selected);
  shot("list-end");
  for (let i = 0; i < 12 && !byId(await dump(), "rows-item-1"); i++) swipe(x, screenH * 0.35, screenH * 0.85, 250);
  await sleep(800);
  const before = Number(words(await see("refreshes")).match(/\d+/)[0]);
  swipe(x, screenH * 0.3, screenH * 0.8, 700);
  await until("one more refresh", (n) => Number(words(byId(n, "refreshes") ?? { children: [] }).match(/\d+/)?.[0]) > before);
});

const ways = {
  "the close button": async () => press(await see("sheet-close")),
  "a button in the footer": async () => press(await see("sheet-done")),
  "the backdrop": async (sheet) => at(screenW / 2, sheet.top / 2),
  "a swipe down on the header": async () => {
    const title = await see("sheet-title");
    swipe(screenW / 3, (title.top + title.bottom) / 2, (title.top + title.bottom) / 2 + 220 * dp, 300);
  },
  "the back button": async () => back(),
};
await check("The Sheet follows a finger, and closes when it lets go far down", async () => {
  await start();
  await openSheet();
  const title = await see("sheet-title");
  const [x, y] = [Math.round(screenW / 3), Math.round((title.top + title.bottom) / 2)];
  const under = [screenW / 2, title.top + 20 * dp];
  const still = luminance(pixels().at(...under));
  sh(`input motionevent DOWN ${x} ${y}`);
  for (let i = 1; i <= 8; i++) sh(`input motionevent MOVE ${x} ${Math.round(y + i * 25 * dp)}`);
  await sleep(300);
  const moved = luminance(pixels().at(...under));
  shot("sheet-dragged");
  sh(`input motionevent UP ${x} ${Math.round(y + 200 * dp)}`);
  must(still > 0.9 && moved < 0.6, `Where the sheet was the light went from ${still.toFixed(2)} to ${moved.toFixed(2)}`);
  await pageAnswers();
});

for (const [way, act] of Object.entries(ways)) {
  await check(`The Sheet closes by ${way}, and the page answers after it`, async () => {
    await start();
    const sheet = await openSheet();
    must(sheet.bottom >= screenH - 1 && sheet.top > 0, `The sheet is at ${sheet.top} to ${sheet.bottom} of ${screenH}`);
    if (way === "the close button") {
      shot("sheet-light");
      bigEnough(await dump(), 4);
      const done = await see("sheet-done");
      must(done.bottom <= screenH - 48 * dp + 1, "The footer is under the navigation bar");
    }
    await act(sheet);
    await pageAnswers();
  });
}

await check("A short drag does not close the Sheet", async () => {
  await start();
  const sheet = await openSheet();
  const title = await see("sheet-title");
  const y = (title.top + title.bottom) / 2;
  swipe(screenW / 3, y, y + 40 * dp, 600);
  await sleep(600);
  const after = await see("sheet");
  must(Math.abs(after.top - sheet.top) <= 1, `The sheet stayed at ${after.top}, it was at ${sheet.top}`);
});

await check("The Sheet's field stays above the keyboard", async () => {
  await start();
  await openSheet();
  press(await see("sheet-field"));
  const top = await keyboard(true);
  const field = await until("the field above the keyboard", (n) => {
    const f = byId(n, "sheet-field");
    return f && f.bottom <= top && f.height / dp >= TOUCH - 3 && f;
  });
  sh("input text Oslo");
  await says("sheet-field", "Oslo");
  shot("sheet-keyboard");
  const done = byId(await dump(), "sheet-done");
  must(done && done.bottom <= top, `The footer is under the keyboard: ${done?.bottom} against ${top}`);
  must(top - done.bottom < 30 * dp, `There is a gap of ${Math.round((top - done.bottom) / dp)} dp between the footer and the keyboard`);
  // First back: the keyboard. Second: the sheet.
  back();
  await keyboard(false);
  const sheet = await see("sheet");
  must(sheet.bottom >= screenH - 1, "The sheet did not come back down after the keyboard");
  back();
  await pageAnswers();
  return `field ends ${Math.round((top - field.bottom) / dp)} dp above it`;
});

await check("Touch targets are at least 44 dp", async () => {
  await start();
  return `${bigEnough(await dump(), 8)} on the first screen`;
});

await check("Dark mode follows the phone while the app runs", async () => {
  await start();
  await says("mode", "light mode");
  const corner = [4 * dp, screenH / 2];
  const light = pixels().at(...corner);
  sh("cmd uimode night yes");
  try {
    await says("mode", "dark mode");
    await sleep(500);
    const image = pixels();
    const dark = image.at(...corner);
    must(luminance(light) > 0.8 && luminance(dark) < 0.05, `The page went from ${light} to ${dark}`);
    const nodes = await dump();
    for (const id of ["mode", "presses", "press", "open-sheet", "name-label"]) {
      const c = contrast(image, byId(nodes, id));
      must(c >= 4.5, `"${id}" has a contrast of ${c.toFixed(1)}`);
    }
    shot("try-dark");
    await openSheet();
    shot("sheet-dark");
    await start("rows");
    shot("list-dark");
  } finally {
    sh("cmd uimode night no");
  }
  await start();
  await says("mode", "light mode");
});

await check("Text at twice the size is not cut", async () => {
  sh("settings put system font_scale 2.0");
  try {
    await start();
    const nodes = await dump();
    const grown = [];
    for (const [id, was] of Object.entries(normalHeight)) {
      const n = byId(nodes, id);
      if (!n) continue; // Further down the page now.
      must(n.height >= was * 1.3, `"${id}" is ${n.height} px high, it was ${was}`);
      grown.push(id);
    }
    must(grown.length >= 5, `Only ${grown} could be measured`);
    const inside = (all) => {
      for (const n of all.filter((m) => m.text)) {
        must(n.left >= 0 && n.right <= screenW, `"${n.text}" runs off the side`);
        for (let p = n.parent; p && !/ScrollView/.test(p.role); p = p.parent) {
          must(n.left >= p.left && n.right <= p.right && n.top >= p.top && n.bottom <= p.bottom, `"${n.text}" is outside "${p.id}"`);
        }
      }
    };
    inside(nodes);
    shot("try-large-text");
    swipe(screenW / 2, screenH * 0.8, screenH * 0.2, 400);
    await sleep(800);
    inside(await dump());
    shot("try-large-text-end");
    swipe(screenW / 2, screenH * 0.3, screenH * 0.9, 300);
    await sleep(800);
    await openSheet();
    const sheet = await dump();
    inside(sheet);
    const close = byId(sheet, "sheet-close");
    const done = byId(sheet, "sheet-done");
    must(close && done && done.bottom <= screenH - 48 * dp + 1, "The header or the footer is not on the screen");
    shot("sheet-large-text");
    press(done);
    await gone("sheet");
    await start("rows");
    inside(await dump());
    shot("list-large-text");
    return `${grown.length} texts measured`;
  } finally {
    sh("settings put system font_scale 1.0");
  }
});

await check("With animations off the Sheet still opens and closes", async () => {
  for (const s of ["window_animation_scale", "transition_animation_scale", "animator_duration_scale"]) sh(`settings put global ${s} 0`);
  try {
    await start();
    for (const act of Object.values(ways)) {
      await act(await openSheet());
      await pageAnswers();
    }
  } finally {
    for (const s of ["window_animation_scale", "transition_animation_scale", "animator_duration_scale"]) sh(`settings put global ${s} 1`);
  }
});

await check("Every component in light and in dark", async () => {
  await start("all");
  await see("light");
  for (let i = 1; i <= 9; i++) {
    shot(`everything-${i}`);
    swipe(screenW / 2, screenH * 0.85, screenH * 0.25, 900);
    await sleep(700);
  }
  await see("dark");
});

await check("No crash and no JavaScript error in the log", async () => {
  const log = adb("logcat", "-d", "-v", "threadtime");
  writeFileSync(join(out, "logcat.txt"), log);
  must(log.includes(APP), "The log does not mention the app, so it proves nothing");
  const bad = log.split("\n").filter((l) => /FATAL EXCEPTION|ReactNativeJS.*(Error|Invariant)|\sE\sReactNativeJS/.test(l)
    || (l.includes(APP) && /Fatal signal|>>> .* <<<|ANR in|has died: fg/.test(l)));
  must(bad.length === 0, bad.slice(0, 5).join(" | "));
});

const failed = results.filter((ok) => !ok).length;
console.log(`${results.length} checks, ${failed} failed`);
process.exit(failed ? 1 : 0);
