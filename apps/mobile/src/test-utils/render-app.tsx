import { QueryClient } from '@tanstack/react-query';
import { renderRouter } from 'expo-router/testing-library';
import type { ComponentType, ReactNode } from 'react';

import { AppProviders } from '@/session/app-providers';
import { createSessionManager } from '@/session/session-manager';

import { memorySessionStorage, type MemorySessionStorage } from './memory-session-storage';

export const testApiUrl = 'https://api.example.test';

export const signedInStorage = (email = 'operadora.a@tappy.example'): MemorySessionStorage =>
  memorySessionStorage(
    JSON.stringify({
      session: {
        accessToken: 'access-a',
        accessExpiresAt: '2099-01-01T00:00:00Z',
        refreshToken: 'refresh-a',
        refreshExpiresAt: '2099-02-01T00:00:00Z',
      },
      identity: { reference: 'ref-a', email, role: 'operator', status: 'active' },
    }),
  );

export const renderApp = (
  routes: Record<string, ComponentType>,
  options: {
    initialUrl: string;
    storage: MemorySessionStorage;
    apiUrl?: string;
    demo?: boolean;
  },
) => {
  const apiUrl = options.apiUrl ?? testApiUrl;
  const demo = options.demo ?? false;
  const manager = createSessionManager({
    apiUrl,
    storage: options.storage,
    now: () => new Date(),
  });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <AppProviders
      manager={manager}
      apiUrl={apiUrl}
      storageScope={demo ? 'demo' : 'test'}
      queryClient={queryClient}
      demo={demo}
    >
      {children}
    </AppProviders>
  );
  return renderRouter(routes, { initialUrl: options.initialUrl, wrapper: Wrapper });
};
