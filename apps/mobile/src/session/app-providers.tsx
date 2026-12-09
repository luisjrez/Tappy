import { type QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { SessionProvider } from './session-context';
import type { SessionManager } from './session-manager';

type AppProvidersProps = {
  manager: SessionManager | null;
  apiUrl: string | null;
  queryClient: QueryClient;
  children: ReactNode;
};

export const AppProviders = ({ manager, apiUrl, queryClient, children }: AppProvidersProps) => (
  <QueryClientProvider client={queryClient}>
    <SessionProvider manager={manager} apiUrl={apiUrl}>
      {children}
    </SessionProvider>
  </QueryClientProvider>
);
