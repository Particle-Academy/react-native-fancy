// Breaks one thing at a time; the named test file must notice every one. Each file is
// restored in a `finally`. Exits 1 if a break survives, 2 if a pattern is no longer in
// the file.
//
//   node tests/sabotage.mjs            all of them
//   node tests/sabotage.mjs Sheet      only the names that contain "Sheet"
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const jest = fileURLToPath(new URL("../node_modules/jest/bin/jest.js", import.meta.url));
const C = "src/components/";

const BREAKS = [
  ["Theme: one generated colour edited by hand", "src/theme/tokens.generated.ts", '"error": "#e7000b"', '"error": "#e7000c"', "theme-tokens"],
  ["Theme: a text colour under 4.5:1", "src/theme/tokens.generated.ts", '"text-muted": "#71717b"', '"text-muted": "#9f9fa9"', "theme-tokens"],
  ["Theme: ignores the phone's setting", "src/theme/ThemeProvider.tsx", 'mode === "system" ? (phone === "dark" ? "dark" : "light") : mode', 'mode === "dark" ? "dark" : "light"', "theme.test"],
  ["Theme: overrides dropped", "src/theme/theme.ts", "LIGHT_COLORS), ...own }", "LIGHT_COLORS) }", "theme.test"],
  ["Text: always the light colour", "src/theme/theme.ts", 'mode === "dark" ? DARK_COLORS : LIGHT_COLORS', "LIGHT_COLORS", "text-icon"],
  ["Text: stops following the system text size", C + "Text.tsx", "<NativeText {...props}", "<NativeText allowFontScaling={false} {...props}", "kit"],
  ["Text: muted text on a muted card", "src/theme/theme.ts", 'onMuted && !overridden.has("text-muted")', "false", "card"],
  ["Icon: heard by screen readers", C + "Icon.tsx", "accessibilityElementsHidden: true, importantForAccessibility", "importantForAutofill: undefined, importantForContentCapture", "text-icon"],
  ["Icon: late registration not drawn", C + "icons.ts", "for (const listener of listeners) listener();", "", "text-icon"],
  ["Button: loading can be pressed", C + "Button.tsx", "disabled={off}", "disabled={disabled}", "button"],
  ["Button: busy not announced", C + "Button.tsx", "...(loading ? { busy: true } : null),", "", "button"],
  ["Button: under 44 points", C + "Button.tsx", "minHeight: HEIGHT[size],", "minHeight: HEIGHT[size] - 8,", "button"],
  ["Button: unreadable label on a warning fill", C + "Button.tsx", "solid(p[400], p[500], p[950])", 'solid(p[400], p[500], "#ffffff")', "button"],
  ["Input: keeps its own value", C + "TextField.tsx", "          value={value}\n", "          defaultValue={value}\n", "fields"],
  ["Input: invalid not spoken", C + "TextField.tsx", "bad && invalidLabel]", "false]", "fields"],
  ["Input: disabled can be edited", C + "TextField.tsx", "editable={!disabled}", "editable", "fields"],
  ["Input: password shown", C + "Input.tsx", 'secureTextEntry={type === "password"}', "secureTextEntry={false}", "fields"],
  ["Input: a new error not announced on iOS", C + "TextField.tsx", "error !== lastError.current && Platform", "false && Platform", "fields"],
  ["Textarea: rows ignore the system text size", C + "Textarea.tsx", ".lineHeight * fontScale", ".lineHeight", "fields"],
  ["Textarea: maxRows ignored", C + "Textarea.tsx", "autoResize ? maxRows : minRows", "autoResize ? undefined : minRows", "fields"],
  ["Card: parts lose their handles", C + "Card.tsx", "testID ?? partId(card.testID, edge)", "testID", "card"],
  ["Card: explicit padding ignored", C + "Card.tsx", "value={{ padding, sections, testID }}", "value={{ padding: size, sections, testID }}", "card"],
  ["Card: disabled can be pressed", C + "Card.tsx", "      disabled={disabled}\n", "", "card"],
  ["List: says empty while loading", C + "List.tsx", "        loading ? (\n", "        false ? (\n", "list"],
  ["List: selects by itself", C + "List.tsx", "item.id === value : undefined", 'item.id === (value && "b") : undefined', "list"],
  ["List: draws every row", C + "List.tsx", "      {...rest}\n      ref={ref}\n      testID={testID}", "      {...rest}\n      initialNumToRender={1000}\n      ref={ref}\n      testID={testID}", "list"],
  ["List: refresh never starts", C + "List.tsx", "onRefresh={onRefresh} tintColor", "onRefresh={() => {}} tintColor", "list"],
  ["Sheet: asks twice", C + "Sheet.tsx", "() => () => latest.current.onOpenChange(false)", "() => () => { latest.current.onOpenChange(false); latest.current.onOpenChange(false); }", "sheet"],
  ["Sheet: gone before it has slid out", C + "Sheet.tsx", "    slide.start(", "    if (!open) setDrawn(false);\n    slide.start(", "sheet"],
  ["Sheet: the back button does nothing", C + "Sheet.tsx", "onRequestClose={close}", "onRequestClose={() => {}}", "sheet"],
  ["Sheet: a swipe does nothing", C + "Sheet.tsx", "g.vy > SWIPE.speed)) close();", "g.vy > SWIPE.speed)) return;", "sheet"],
  ["Sheet: does not take a touch when it starts", C + "Sheet.tsx", "asked = 0;\n        return true;", "asked = 0;\n        return false;", "sheet"],
  ["Sheet: forgets the way before it took a swipe over", C + "Sheet.tsx", "before = asked;", "before = 0;", "sheet"],
  ["Sheet: safe area kept over the keyboard", C + "Sheet.tsx", "keyboard ? 0 : ", "", "sheet"],
  ["Field: border inside the 44", C + "TextField.tsx", "TOUCH + 2", "TOUCH", "fields"],
  ["Sheet: any swipe closes", C + "Sheet.tsx", "dy > 0 && (dy > SWIPE.distance || g.vy > SWIPE.speed)", "true", "sheet"],
  ["Sheet: what is behind it can be read", C + "Sheet.tsx", "            accessibilityViewIsModal\n", "", "sheet"],
  ["Sheet: long content does not scroll", C + "Sheet.tsx", "{ children, scroll = true, style }", "{ children, scroll = false, style }", "sheet"],
  ["Sheet: under the keyboard", C + "Sheet.tsx", 'behavior="padding"', "enabled={false}", "sheet"],
  ["Sheet: moves with reduce motion on", C + "Sheet.tsx", "if (reduceMotion) {", "if (false) {", "sheet"],
  ["Kit: the whole Lucide set named in the source", C + "Icon.tsx", "import { useTheme } from", 'export type * as All from "lucide-react-native";\nimport { useTheme } from', "kit"],
];

const only = process.argv[2] ?? "";
const chosen = BREAKS.filter(([name]) => name.includes(only));
let survived = 0;
let missing = 0;
for (const [name, rel, search, replace, suite] of chosen) {
  const path = fileURLToPath(new URL(`../${rel}`, import.meta.url));
  const original = readFileSync(path, "utf8");
  if (!original.includes(search)) {
    console.log(`MISSING  ${name}: pattern not found in ${rel}`);
    missing += 1;
    continue;
  }
  try {
    writeFileSync(path, original.replace(search, () => replace));
    const run = spawnSync(process.execPath, [jest, `tests/${suite}`], { cwd: root, encoding: "utf8" });
    // A break that only stops the file from loading proves nothing about the assertions.
    const ran = /Tests: .*[1-9][0-9]* failed/.test(run.stderr);
    console.log(`${run.status === 0 ? "SURVIVED" : ran ? "caught  " : "NOT RUN "} ${name}`);
    if (run.status === 0 || !ran) survived += 1;
  } finally {
    writeFileSync(path, original);
  }
}
console.log(`sabotage: ${chosen.length} breaks, ${chosen.length - survived - missing} caught, ${survived} not caught, ${missing} missing`);
process.exit(missing ? 2 : survived ? 1 : 0);
