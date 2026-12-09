import { type QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { DemoModeProvider } from '@/demo/demo-mode';
import { SelectedMerchantProvider } from '@/features/merchant/selected-merchant';

import { SessionProvider } from './session-context';
import type { SessionManager } from './session-manager';

type AppProvidersProps = {
  manager: SessionManager | null;
  apiUrl: string | null;
  storageScope: string;
  queryClient: QueryClient;
  demo: boolean;
  children: ReactNode;
};

export const AppProviders = ({
  manager,
  apiUrl,
  storageScope,
  queryClient,
  demo,
  children,
}: AppProvidersProps) => (
  <DemoModeProvider demo={demo}>
    <QueryClientProvider client={queryClient}>
      <SessionProvider manager={manager} apiUrl={apiUrl} storageScope={storageScope}>
        <SelectedMerchantProvider>{children}</SelectedMerchantProvider>
      </SessionProvider>
    </QueryClientProvider>
  </DemoModeProvider>
);
