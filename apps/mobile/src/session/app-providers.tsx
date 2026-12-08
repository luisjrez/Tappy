import { type QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { SelectedMerchantProvider } from '@/features/merchant/selected-merchant';

import { SessionProvider } from './session-context';
import type { SessionManager } from './session-manager';

type AppProvidersProps = {
  manager: SessionManager | null;
  apiUrl: string | null;
  storageScope: string;
  queryClient: QueryClient;
  children: ReactNode;
};

export const AppProviders = ({
  manager,
  apiUrl,
  storageScope,
  queryClient,
  children,
}: AppProvidersProps) => (
  <QueryClientProvider client={queryClient}>
    <SessionProvider manager={manager} apiUrl={apiUrl} storageScope={storageScope}>
      <SelectedMerchantProvider>{children}</SelectedMerchantProvider>
    </SessionProvider>
  </QueryClientProvider>
);
