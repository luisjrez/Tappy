import type { ConfigContext, ExpoConfig } from 'expo/config';

import { type EnvironmentName, parseEnvironment } from './src/config/environment.ts';

const identifiers: Record<EnvironmentName, { name: string; bundle: string }> = {
  development: { name: 'Tappy Dev', bundle: 'mx.tappy.mobile.dev' },
  preview: { name: 'Tappy Prueba', bundle: 'mx.tappy.mobile.preview' },
};

export default ({ config }: ConfigContext): ExpoConfig => {
  const result = parseEnvironment(process.env);
  if (!result.ok) {
    throw new Error(`Invalid Tappy mobile configuration:\n- ${result.errors.join('\n- ')}`);
  }
  const { environment } = result;
  const identity = identifiers[environment.name];

  return {
    ...config,
    owner: 'manueljf',
    name: identity.name,
    slug: 'tappy',
    version: '0.1.0',
    orientation: 'portrait',
    scheme: 'tappy',
    userInterfaceStyle: 'automatic',
    icon: './assets/brand/icon.png',
    ios: {
      bundleIdentifier: identity.bundle,
      supportsTablet: false,
      icon: {
        light: './assets/brand/icon.png',
        dark: './assets/brand/icon-dark.png',
        tinted: './assets/brand/icon-tinted.png',
      },
    },
    android: {
      package: identity.bundle,
      adaptiveIcon: {
        foregroundImage: './assets/brand/icon.png',
        backgroundColor: '#185C46',
      },
    },
    plugins: [
      'expo-router',
      'expo-secure-store',
      [
        'expo-splash-screen',
        {
          backgroundColor: '#185C46',
          image: './assets/brand/icon.png',
          imageWidth: 120,
          dark: { backgroundColor: '#111513', image: './assets/brand/icon-dark.png' },
        },
      ],
    ],
    experiments: { typedRoutes: true, reactCompiler: true },
    extra: {
      eas: { projectId: '7f2bad27-4d84-47bb-a712-9eef6a5edd77' },
      commit: process.env.EAS_BUILD_GIT_COMMIT_HASH ?? null,
    },
  };
};
