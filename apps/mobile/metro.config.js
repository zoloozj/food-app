const { getDefaultConfig } = require('expo/metro-config');
const path = require('node:path');

const config = getDefaultConfig(__dirname);

// Zustand ships ESM builds (.mjs) that contain `import.meta.env` — a Vite-
// specific idiom that Metro does not transform. Force all zustand/* imports
// to their CJS builds so the web bundle never contains `import.meta`.
const originalResolveRequest = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === 'web' && /^zustand($|\/)/.test(moduleName)) {
    const subpath = moduleName.slice('zustand'.length); // '' | '/vanilla' | etc.
    const resolved = subpath
      ? path.join(__dirname, 'node_modules/zustand', `${subpath}.js`)
      : path.join(__dirname, 'node_modules/zustand/index.js');
    return { type: 'sourceFile', filePath: resolved };
  }

  if (originalResolveRequest) {
    return originalResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
