import type { SessionStorage } from '@/session/session-manager';

export type MemorySessionStorage = SessionStorage & { value: string | null };

export const memorySessionStorage = (initial: string | null = null): MemorySessionStorage => {
  const storage: MemorySessionStorage = {
    value: initial,
    load: async () => storage.value,
    save: async (value) => {
      storage.value = value;
    },
    clear: async () => {
      storage.value = null;
    },
  };
  return storage;
};
