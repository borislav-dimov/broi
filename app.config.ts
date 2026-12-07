import type { ExpoConfig } from 'expo/config';
import { withSettingsGradle, type ConfigPlugin } from 'expo/config-plugins';
import { brand } from './src/config/brand.ts';

// Gradle forbids project names ending in '.', so use the slug there; the launcher label stays brand.name.
const withGradleProjectName: ConfigPlugin = (cfg) =>
  withSettingsGradle(cfg, (c) => {
    c.modResults.contents = c.modResults.contents.replace(/rootProject\.name\s*=\s*['"].*['"]/, `rootProject.name = '${brand.slug}'`);
    return c;
  });

const config: ExpoConfig = {
  name: brand.name,
  slug: brand.slug,
  scheme: brand.scheme,
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  ios: {
    supportsTablet: false,
    bundleIdentifier: brand.bundleId,
    icon: './assets/icon.png',
  },
  android: {
    package: brand.bundleId,
    icon: './assets/icon.png',
    // Expo prebuild also emits ic_launcher_round from these layers.
    adaptiveIcon: {
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundColor: brand.iconBackground,
    },
    predictiveBackGestureEnabled: false,
  },
  web: { favicon: './assets/favicon.png' },
  plugins: [
    'expo-router',
    'expo-secure-store',
    'expo-localization',
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 160,
        resizeMode: 'contain',
        backgroundColor: '#F7F8FC',
        dark: { image: './assets/splash-icon.png', backgroundColor: '#0D1017' },
      },
    ],
  ],
  experiments: { typedRoutes: true },
};

export default withGradleProjectName(config);
