import type { ConfigContext } from 'expo/config';

import appConfig from '../../app.config';

const context: ConfigContext = {
  projectRoot: '.',
  staticConfigPath: null,
  packageJsonPath: null,
  config: {},
};

const withVariables = (variables: Record<string, string>) => {
  const saved = { ...process.env };
  Object.assign(process.env, variables);
  try {
    return appConfig(context);
  } finally {
    process.env = saved;
  }
};

describe('app config', () => {
  it('belongs to the EAS project and embeds the commit of the build', () => {
    const config = withVariables({
      EXPO_PUBLIC_TAPPY_ENV: 'preview',
      EXPO_PUBLIC_TAPPY_API_URL: 'https://api.example.test',
      EAS_BUILD_GIT_COMMIT_HASH: '90f145f2c8a7b1d4e5f60718293a4b5c6d7e8f90',
    });

    expect(config.owner).toBe('manueljf');
    expect(config.extra).toEqual({
      eas: { projectId: '7f2bad27-4d84-47bb-a712-9eef6a5edd77' },
      commit: '90f145f2c8a7b1d4e5f60718293a4b5c6d7e8f90',
    });
    expect(config.ios?.bundleIdentifier).toBe('mx.tappy.mobile.preview');
    expect(config.android?.package).toBe('mx.tappy.mobile.preview');
  });

  it('leaves the commit empty outside an EAS build', () => {
    const config = withVariables({
      EXPO_PUBLIC_TAPPY_ENV: 'development',
      EXPO_PUBLIC_TAPPY_API_URL: 'http://localhost:8010',
    });

    expect(config.extra?.commit).toBeNull();
  });
});
