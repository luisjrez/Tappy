export type EnvironmentName = 'development' | 'preview' | 'demo';

export const DEMO_API_URL = 'demo://tappy';

export type AppEnvironment = {
  name: EnvironmentName;
  apiUrl: string;
  label: string;
  storybook: boolean;
};

export type EnvironmentResult =
  { ok: true; environment: AppEnvironment } | { ok: false; errors: string[] };

const labels: Record<EnvironmentName, string> = {
  development: 'Desarrollo',
  preview: 'Prueba',
  demo: 'Demostración',
};

const secretPattern = /(SECRET|TOKEN|PASSWORD|PRIVATE|API_KEY|PEY|CLABE)/;

const isEnvironmentName = (value: string | undefined): value is EnvironmentName =>
  value === 'development' || value === 'preview' || value === 'demo';

const parseUrl = (value: string | undefined): URL | null => {
  if (value === undefined) {
    return null;
  }
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
};

const secretLikeNames = (raw: Record<string, string | undefined>): string[] =>
  Object.keys(raw)
    .filter((name) => name.startsWith('EXPO_PUBLIC_') && secretPattern.test(name))
    .map(
      (name) =>
        `${name} looks like a secret; public variables are embedded in the app and must not hold credentials`,
    );

const parseDemo = (
  raw: Record<string, string | undefined>,
  errors: string[],
): EnvironmentResult => {
  if (raw.EXPO_PUBLIC_TAPPY_API_URL !== undefined && raw.EXPO_PUBLIC_TAPPY_API_URL !== '') {
    errors.push(
      'EXPO_PUBLIC_TAPPY_API_URL must not be set in demo; the demo never uses the network',
    );
  }
  if (raw.EXPO_PUBLIC_STORYBOOK_ENABLED === 'true') {
    errors.push('EXPO_PUBLIC_STORYBOOK_ENABLED is only allowed in development');
  }
  return errors.length > 0
    ? { ok: false, errors }
    : {
        ok: true,
        environment: { name: 'demo', apiUrl: DEMO_API_URL, label: labels.demo, storybook: false },
      };
};

export const parseEnvironment = (raw: Record<string, string | undefined>): EnvironmentResult => {
  const errors = secretLikeNames(raw);
  const name = raw.EXPO_PUBLIC_TAPPY_ENV;
  if (name === 'demo') {
    return parseDemo(raw, errors);
  }
  const url = parseUrl(raw.EXPO_PUBLIC_TAPPY_API_URL);

  if (!isEnvironmentName(name)) {
    errors.push('EXPO_PUBLIC_TAPPY_ENV must be one of: development, preview, demo');
  }
  if (url === null) {
    errors.push('EXPO_PUBLIC_TAPPY_API_URL must be an absolute http(s) URL');
  } else if (isEnvironmentName(name) && name !== 'development' && url.protocol !== 'https:') {
    errors.push(`EXPO_PUBLIC_TAPPY_API_URL must use https in ${name}`);
  }

  const storybook = raw.EXPO_PUBLIC_STORYBOOK_ENABLED === 'true';
  if (storybook && name !== 'development') {
    errors.push('EXPO_PUBLIC_STORYBOOK_ENABLED is only allowed in development');
  }

  if (errors.length > 0 || !isEnvironmentName(name) || url === null) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    environment: { name, apiUrl: url.href.replace(/\/$/, ''), label: labels[name], storybook },
  };
};
