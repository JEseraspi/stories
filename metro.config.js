const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Saved browser profiles and exported previews can contain filesystem links.
config.resolver.blockList = [].concat(
  config.resolver.blockList ?? [],
  /(^|[\\/])\.artifacts([\\/]|$)/,
);

module.exports = config;
