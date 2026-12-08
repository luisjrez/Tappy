import { createContext, type ReactNode, useContext, useMemo, useState } from 'react';

import type { Session } from '@/api/auth';
import type { Identity } from '@/domain/access';

export type SignedIn = {
  session: Session;
  identity: Identity;
};

type SessionValue = {
  current: SignedIn | null;
  signIn: (signedIn: SignedIn) => void;
  signOut: () => void;
};

const SessionContext = createContext<SessionValue | null>(null);

export const SessionProvider = ({ children }: { children: ReactNode }) => {
  const [current, setCurrent] = useState<SignedIn | null>(null);
  const value = useMemo<SessionValue>(
    () => ({ current, signIn: setCurrent, signOut: () => setCurrent(null) }),
    [current],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
};

export const useSession = (): SessionValue => {
  const value = useContext(SessionContext);
  if (value === null) {
    throw new Error('useSession must be used inside SessionProvider');
  }
  return value;
};
