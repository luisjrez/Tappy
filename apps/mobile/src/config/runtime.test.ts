import { isCatalogEnabled, readAppEnvironment } from './runtime';

describe('readAppEnvironment', () => {
  it('reads the environment inlined in the bundle', () => {
    expect(
      readAppEnvironment({
        EXPO_PUBLIC_TAPPY_ENV: 'preview',
        EXPO_PUBLIC_TAPPY_API_URL: 'https://api.example.test',
      }),
    ).toEqual({
      name: 'preview',
      apiUrl: 'https://api.example.test',
      label: 'Prueba',
      storybook: false,
    });
  });

  it.each([
    {},
    { EXPO_PUBLIC_TAPPY_ENV: 'production', EXPO_PUBLIC_TAPPY_API_URL: 'https://x.test' },
  ])('returns null for a missing or invalid environment %p', (variables) => {
    expect(readAppEnvironment(variables)).toBeNull();
  });
});

describe('isCatalogEnabled', () => {
  it('enables the catalog only for a development bundle built with the flag', () => {
    const withFlag = readAppEnvironment({
      EXPO_PUBLIC_TAPPY_ENV: 'development',
      EXPO_PUBLIC_TAPPY_API_URL: 'http://localhost:8000',
      EXPO_PUBLIC_STORYBOOK_ENABLED: 'true',
    });
    const withoutFlag = readAppEnvironment({
      EXPO_PUBLIC_TAPPY_ENV: 'development',
      EXPO_PUBLIC_TAPPY_API_URL: 'http://localhost:8000',
    });
    const preview = readAppEnvironment({
      EXPO_PUBLIC_TAPPY_ENV: 'preview',
      EXPO_PUBLIC_TAPPY_API_URL: 'https://api.example.test',
      EXPO_PUBLIC_STORYBOOK_ENABLED: 'true',
    });

    expect(isCatalogEnabled(withFlag)).toBe(true);
    expect(isCatalogEnabled(withoutFlag)).toBe(false);
    expect(isCatalogEnabled(preview)).toBe(false);
    expect(isCatalogEnabled(null)).toBe(false);
  });
});
