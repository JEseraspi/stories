const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['.expo/**', '.expo-scaffold/**', '.artifacts/**', 'dist/**', 'coverage/**'],
  },
  {
    files: ['src/game/**/*.{ts,tsx}'],
    ignores: ['src/game/session/**'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{
          group: [
            'react', 'react/*', 'react-native', 'react-native-*', 'react-native/**',
            'expo', 'expo-*', 'expo-*/**', '@expo/**', '@shopify/**',
            '@/app/**', '@/providers/**', '@/services/**', '@/scenes/**', '@/ui/**', '@/layout/**', '@/modules/**',
            '**/app/**', '**/providers/**', '**/services/**', '**/scenes/**', '**/ui/**', '**/layout/**', '**/modules/**',
            '@/game/session', '@/game/session/**', '**/session', '**/session/**',
          ],
          message: 'Keep the story engine pure. Use typed commands and the session/service boundary for platform work.',
        }],
      }],
      'no-restricted-globals': ['error', 'fetch', 'setTimeout', 'setInterval', 'requestAnimationFrame'],
    },
  },
  {
    files: ['src/app/**/*.{ts,tsx}', 'src/ui/**/*.{ts,tsx}', 'src/scenes/**/*.{ts,tsx}', 'src/layout/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{
          group: ['expo-audio', 'expo-sqlite', 'expo-audio/**', 'expo-sqlite/**', '@/services', '@/services/**', '**/services', '**/services/**'],
          message: 'Presentation dispatches session events. Audio and persistence belong behind the session coordinator.',
        }],
      }],
    },
  },
]);
