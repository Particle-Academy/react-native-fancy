const expoPreset = require("jest-expo/jest-preset");
// The fixed selector stack is ESM. Transform its real files through Expo's
// Babel pipeline; keep all of the preset's other exclusions.
const selectorModules = "css-select|css-what|domutils|domhandler|dom-serializer|domelementtype|entities|boolbase|nth-check";

module.exports = {
  preset: "jest-expo",
  transformIgnorePatterns: expoPreset.transformIgnorePatterns.map((pattern) =>
    pattern.replace("/node_modules/", `/node_modules/(?!(?:${selectorModules})/)`),
  ),
  testMatch: ["<rootDir>/tests/**/*.test.ts", "<rootDir>/tests/**/*.test.tsx"],
  modulePathIgnorePatterns: ["<rootDir>/example/", "<rootDir>/compat/"],
  // Metro reads Lucide's ES modules; Jest cannot, so tests take the CommonJS copy of the same icon.
  moduleNameMapper: { "^lucide-react-native/icons/(.*)$": "<rootDir>/node_modules/lucide-react-native/dist/cjs/icons/$1.js" },
  maxWorkers: 3,
  // The first test of a file also waits for Babel to compile React Native.
  testTimeout: 30000,
};
