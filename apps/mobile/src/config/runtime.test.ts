import type { AppEnvironment } from './environment';
import { isCatalogEnabled, readAppEnvironment } from './runtime';

describe('readAppEnvironment', () => {
  it('reads the environment embedded by the build', () => {
    expect(
      readAppEnvironment({ environment: { name: 'preview', apiUrl: 'https://api.example.test' } }),
    ).toEqual({
      name: 'preview',
      apiUrl: 'https://api.example.test',
      label: 'Prueba',
      storybook: false,
    });
  });

  it.each([undefined, null, {}, { environment: { name: 'production', apiUrl: 'https://x.test' } }])(
    'returns null for a missing or invalid embedded environment %p',
    (extra) => {
      expect(readAppEnvironment(extra)).toBeNull();
    },
  );
});

describe('isCatalogEnabled', () => {
  const development: AppEnvironment = {
    name: 'development',
    apiUrl: 'http://localhost:8000',
    label: 'Desarrollo',
    storybook: false,
  };
  const preview: AppEnvironment = { ...development, name: 'preview', label: 'Prueba' };

  it('enables the catalog only for a development bundle built with the flag', () => {
    expect(isCatalogEnabled(development, 'true')).toBe(true);
    expect(isCatalogEnabled(development, undefined)).toBe(false);
    expect(isCatalogEnabled(preview, 'true')).toBe(false);
    expect(isCatalogEnabled(null, 'true')).toBe(false);
  });
});
