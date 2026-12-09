import Constants from 'expo-constants';

import { type AppEnvironment, parseEnvironment } from './environment';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const stringField = (source: unknown, key: string): string | undefined => {
  const value = isRecord(source) ? source[key] : undefined;
  return typeof value === 'string' ? value : undefined;
};

export const readAppEnvironment = (extra: unknown): AppEnvironment | null => {
  const environment = isRecord(extra) ? extra.environment : undefined;
  const result = parseEnvironment({
    EXPO_PUBLIC_TAPPY_ENV: stringField(environment, 'name'),
    EXPO_PUBLIC_TAPPY_API_URL: stringField(environment, 'apiUrl'),
    EXPO_PUBLIC_STORYBOOK_ENABLED:
      isRecord(environment) && environment.storybook === true ? 'true' : undefined,
  });
  return result.ok ? result.environment : null;
};

export const appEnvironment = (): AppEnvironment | null =>
  readAppEnvironment(Constants.expoConfig?.extra);

export const isCatalogEnabled = (
  environment: AppEnvironment | null,
  flag: string | undefined,
): boolean => environment?.name === 'development' && flag === 'true';
