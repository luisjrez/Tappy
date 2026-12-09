import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { isRecord, stringField } from '@/lib/guards';

import type { AppEnvironment } from './environment';
import { appEnvironment } from './runtime';

export type BuildInfo = {
  version: string;
  commit: string | null;
  platform: string;
  environment: AppEnvironment | null;
};

const platformNames: Record<string, string> = { ios: 'iOS', android: 'Android' };

export const readBuildInfo = (
  config: unknown,
  platform: string,
  environment: AppEnvironment | null,
): BuildInfo => {
  const extra = isRecord(config) ? config.extra : null;
  return {
    version: stringField(config, 'version') ?? 'desconocida',
    commit: stringField(extra, 'commit') ?? null,
    platform,
    environment,
  };
};

export const describeBuild = (build: BuildInfo): string =>
  [
    `Versión ${build.version}`,
    build.environment?.label ?? 'Configuración no válida',
    platformNames[build.platform] ?? build.platform,
    build.commit === null ? 'sin commit' : build.commit.slice(0, 7),
  ].join(' · ');

export const installedBuild = (): BuildInfo =>
  readBuildInfo(Constants.expoConfig, Platform.OS, appEnvironment());
