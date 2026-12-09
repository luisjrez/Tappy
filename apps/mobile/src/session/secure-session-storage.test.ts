import * as SecureStore from 'expo-secure-store';

import { secureSessionStorage } from './secure-session-storage';

jest.mock('expo-secure-store', () => {
  const values = new Map<string, string>();
  return {
    AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 'after-first-unlock-this-device-only',
    getItemAsync: jest.fn(async (key: string) => values.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      values.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key: string) => {
      values.delete(key);
    }),
  };
});

describe('secureSessionStorage', () => {
  it('keeps sessions in the device keystore, separated by environment and never synced', async () => {
    const development = secureSessionStorage('development');
    const preview = secureSessionStorage('preview');

    await development.save('dev-session');

    expect(await development.load()).toBe('dev-session');
    expect(await preview.load()).toBeNull();
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
      'tappy.session.development',
      'dev-session',
      {
        keychainAccessible: 'after-first-unlock-this-device-only',
      },
    );
  });

  it('clears only its own environment', async () => {
    const development = secureSessionStorage('development');
    const preview = secureSessionStorage('preview');
    await development.save('dev-session');
    await preview.save('preview-session');

    await development.clear();

    expect(await development.load()).toBeNull();
    expect(await preview.load()).toBe('preview-session');
  });
});
