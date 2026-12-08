import {
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
  deleteItemAsync,
  getItemAsync,
  setItemAsync,
} from 'expo-secure-store';

import type { EnvironmentName } from '@/config/environment';

import type { SessionStorage } from './session-manager';

const options = { keychainAccessible: AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };

export const secureSessionStorage = (environment: EnvironmentName): SessionStorage => {
  const key = `tappy.session.${environment}`;
  return {
    load: () => getItemAsync(key, options),
    save: (value) => setItemAsync(key, value, options),
    clear: () => deleteItemAsync(key, options),
  };
};
