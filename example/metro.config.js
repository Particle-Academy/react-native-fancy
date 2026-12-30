// Lets the example use this repo's own build (`npm run build` in the root first) and still
// have one copy of React and React Native: the ones installed here.
const { getDefaultConfig } = require("expo/metro-config");
const path = require("node:path");

const dist = path.resolve(__dirname, "../dist");
const config = getDefaultConfig(__dirname);

config.watchFolders = [dist];
config.resolver.resolveRequest = (context, name, platform) => {
  if (name === "@particle-academy/react-native-fancy") {
    return { type: "sourceFile", filePath: path.join(dist, "index.js") };
  }
  const fromDist = context.originModulePath.startsWith(dist) && !name.startsWith(".");
  const from = fromDist ? { ...context, originModulePath: path.join(__dirname, "App.tsx") } : context;
  return context.resolveRequest(from, name, platform);
};

module.exports = config;
