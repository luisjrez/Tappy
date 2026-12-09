import { type AppEnvironment, parseEnvironment } from './environment';

type BundledVariables = Record<string, string | undefined>;

export const readAppEnvironment = (variables: BundledVariables): AppEnvironment | null => {
  const result = parseEnvironment(variables);
  return result.ok ? result.environment : null;
};

export const appEnvironment = (): AppEnvironment | null =>
  readAppEnvironment({
    EXPO_PUBLIC_TAPPY_ENV: process.env.EXPO_PUBLIC_TAPPY_ENV,
    EXPO_PUBLIC_TAPPY_API_URL: process.env.EXPO_PUBLIC_TAPPY_API_URL,
    EXPO_PUBLIC_STORYBOOK_ENABLED: process.env.EXPO_PUBLIC_STORYBOOK_ENABLED,
  });

export const isCatalogEnabled = (environment: AppEnvironment | null): boolean =>
  environment?.name === 'development' && environment.storybook;
