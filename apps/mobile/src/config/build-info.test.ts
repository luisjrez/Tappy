import type { AppEnvironment } from './environment';
import { describeBuild, readBuildInfo } from './build-info';

const preview: AppEnvironment = {
  name: 'preview',
  apiUrl: 'https://api.example.test',
  label: 'Prueba',
  storybook: false,
};

describe('describeBuild', () => {
  it('names the version, mode, platform and short commit of the installed build', () => {
    expect(
      describeBuild({
        version: '0.1.0',
        commit: '90f145f2c8a7b1d4e5f60718293a4b5c6d7e8f90',
        platform: 'android',
        environment: preview,
      }),
    ).toBe('Versión 0.1.0 · Prueba · Android · 90f145f');
  });

  it('says when the build has no commit or no valid configuration', () => {
    expect(
      describeBuild({ version: '0.1.0', commit: null, platform: 'ios', environment: null }),
    ).toBe('Versión 0.1.0 · Configuración no válida · iOS · sin commit');
  });
});

describe('readBuildInfo', () => {
  it('reads the commit embedded in the app config and ignores anything that is not text', () => {
    expect(
      readBuildInfo({ version: '0.1.0', extra: { commit: 'abc1234' } }, 'ios', preview),
    ).toEqual({ version: '0.1.0', commit: 'abc1234', platform: 'ios', environment: preview });
    expect(readBuildInfo({ extra: { commit: 42 } }, 'android', null)).toEqual({
      version: 'desconocida',
      commit: null,
      platform: 'android',
      environment: null,
    });
  });
});
