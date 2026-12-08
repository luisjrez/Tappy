import { Redirect } from 'expo-router';

import type { AppEnvironment } from '@/config/environment';
import { WelcomeScreen } from '@/features/welcome/welcome-screen';
import { useSession } from '@/session/session-context';

import { RestoringScreen, UnverifiedScreen } from './session-status-screen';

export const EntryScreen = ({ environment }: { environment: AppEnvironment | null }) => {
  const { state, retry, signOut } = useSession();
  const useAnotherAccount = () => {
    void signOut();
  };
  switch (state.status) {
    case 'restoring':
      return <RestoringScreen />;
    case 'unverified':
      return <UnverifiedScreen onRetry={retry} onUseAnotherAccount={useAnotherAccount} />;
    case 'signed_in':
      return <Redirect href="/home" />;
    case 'signed_out':
      return <WelcomeScreen environment={environment} lastSignOut={state.lastSignOut} />;
  }
};
