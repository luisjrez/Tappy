import { parseEnvironment } from './environment';

describe('parseEnvironment', () => {
  it('accepts a development build pointing to a local API', () => {
    const result = parseEnvironment({
      EXPO_PUBLIC_TAPPY_ENV: 'development',
      EXPO_PUBLIC_TAPPY_API_URL: 'http://localhost:8000',
    });

    expect(result).toEqual({
      ok: true,
      environment: {
        name: 'development',
        apiUrl: 'http://localhost:8000',
        label: 'Desarrollo',
        storybook: false,
      },
    });
  });

  it('accepts a preview build over https and labels it as a test environment', () => {
    const result = parseEnvironment({
      EXPO_PUBLIC_TAPPY_ENV: 'preview',
      EXPO_PUBLIC_TAPPY_API_URL: 'https://api.example.test/',
    });

    expect(result).toEqual({
      ok: true,
      environment: {
        name: 'preview',
        apiUrl: 'https://api.example.test',
        label: 'Prueba',
        storybook: false,
      },
    });
  });

  it('runs a demo build against the in-app demo server, never a network API', () => {
    const result = parseEnvironment({ EXPO_PUBLIC_TAPPY_ENV: 'demo' });

    expect(result).toEqual({
      ok: true,
      environment: {
        name: 'demo',
        apiUrl: 'demo://tappy',
        label: 'Demostración',
        storybook: false,
      },
    });
  });

  it('runs a demo build whose profile clears an inherited API address', () => {
    const result = parseEnvironment({
      EXPO_PUBLIC_TAPPY_ENV: 'demo',
      EXPO_PUBLIC_TAPPY_API_URL: '',
    });

    expect(result).toMatchObject({
      ok: true,
      environment: { name: 'demo', apiUrl: 'demo://tappy' },
    });
  });

  it('refuses a demo build that names a network API', () => {
    const result = parseEnvironment({
      EXPO_PUBLIC_TAPPY_ENV: 'demo',
      EXPO_PUBLIC_TAPPY_API_URL: 'https://api.example.test',
    });

    expect(result).toEqual({
      ok: false,
      errors: [
        'EXPO_PUBLIC_TAPPY_API_URL must not be set in demo; the demo never uses the network',
      ],
    });
  });

  it('refuses the demo server address outside a demo build', () => {
    const result = parseEnvironment({
      EXPO_PUBLIC_TAPPY_ENV: 'development',
      EXPO_PUBLIC_TAPPY_API_URL: 'demo://tappy',
    });

    expect(result).toEqual({
      ok: false,
      errors: ['EXPO_PUBLIC_TAPPY_API_URL must be an absolute http(s) URL'],
    });
  });

  it('rejects a missing environment name with a useful message', () => {
    const result = parseEnvironment({ EXPO_PUBLIC_TAPPY_API_URL: 'http://localhost:8000' });

    expect(result).toEqual({
      ok: false,
      errors: ['EXPO_PUBLIC_TAPPY_ENV must be one of: development, preview, demo'],
    });
  });

  it('rejects production because this plan does not deliver an operating build', () => {
    const result = parseEnvironment({
      EXPO_PUBLIC_TAPPY_ENV: 'production',
      EXPO_PUBLIC_TAPPY_API_URL: 'https://api.example.test',
    });

    expect(result.ok).toBe(false);
    expect(result.ok === false && result.errors).toEqual([
      'EXPO_PUBLIC_TAPPY_ENV must be one of: development, preview, demo',
    ]);
  });

  it('rejects a missing or malformed API URL', () => {
    expect(parseEnvironment({ EXPO_PUBLIC_TAPPY_ENV: 'development' })).toEqual({
      ok: false,
      errors: ['EXPO_PUBLIC_TAPPY_API_URL must be an absolute http(s) URL'],
    });
    expect(
      parseEnvironment({ EXPO_PUBLIC_TAPPY_ENV: 'development', EXPO_PUBLIC_TAPPY_API_URL: 'api' }),
    ).toEqual({ ok: false, errors: ['EXPO_PUBLIC_TAPPY_API_URL must be an absolute http(s) URL'] });
  });

  it('requires https outside development', () => {
    const result = parseEnvironment({
      EXPO_PUBLIC_TAPPY_ENV: 'preview',
      EXPO_PUBLIC_TAPPY_API_URL: 'http://api.example.test',
    });

    expect(result).toEqual({
      ok: false,
      errors: ['EXPO_PUBLIC_TAPPY_API_URL must use https in preview'],
    });
  });

  it('refuses public variables that look like secrets without echoing their values', () => {
    const result = parseEnvironment({
      EXPO_PUBLIC_TAPPY_ENV: 'development',
      EXPO_PUBLIC_TAPPY_API_URL: 'http://localhost:8000',
      EXPO_PUBLIC_PEY_API_KEY: 'sk_live_should_not_leak',
    });

    expect(result).toEqual({
      ok: false,
      errors: [
        'EXPO_PUBLIC_PEY_API_KEY looks like a secret; public variables are embedded in the app and must not hold credentials',
      ],
    });
    expect(JSON.stringify(result)).not.toContain('sk_live_should_not_leak');
  });

  it('enables the component catalog only in development', () => {
    const development = parseEnvironment({
      EXPO_PUBLIC_TAPPY_ENV: 'development',
      EXPO_PUBLIC_TAPPY_API_URL: 'http://localhost:8000',
      EXPO_PUBLIC_STORYBOOK_ENABLED: 'true',
    });
    const preview = parseEnvironment({
      EXPO_PUBLIC_TAPPY_ENV: 'preview',
      EXPO_PUBLIC_TAPPY_API_URL: 'https://api.example.test',
      EXPO_PUBLIC_STORYBOOK_ENABLED: 'true',
    });

    expect(development.ok && development.environment.storybook).toBe(true);
    expect(preview).toEqual({
      ok: false,
      errors: ['EXPO_PUBLIC_STORYBOOK_ENABLED is only allowed in development'],
    });
  });
});
