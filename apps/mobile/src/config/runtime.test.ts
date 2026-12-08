import { readAppEnvironment } from './runtime';

describe('readAppEnvironment', () => {
  it('reads the environment embedded by the build', () => {
    expect(
      readAppEnvironment({ environment: { name: 'preview', apiUrl: 'https://api.example.test' } }),
    ).toEqual({ name: 'preview', apiUrl: 'https://api.example.test', label: 'Prueba' });
  });

  it.each([undefined, null, {}, { environment: { name: 'production', apiUrl: 'https://x.test' } }])(
    'returns null for a missing or invalid embedded environment %p',
    (extra) => {
      expect(readAppEnvironment(extra)).toBeNull();
    },
  );
});
