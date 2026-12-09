import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from 'react';

import type { Identity } from '@/domain/access';

import type { RestoreResult, SessionManager, SignedIn, SignOutResult } from './session-manager';

export type { SignedIn } from './session-manager';

export type SessionState =
  | { status: 'restoring' }
  | { status: 'signed_in'; identity: Identity }
  | { status: 'signed_out'; lastSignOut: SignOutResult | null }
  | { status: 'unverified' };

type SessionValue = {
  state: SessionState;
  signIn: (signedIn: SignedIn) => Promise<void>;
  signOut: () => Promise<void>;
  retry: () => void;
};

const SessionContext = createContext<SessionValue | null>(null);

const signedOut: SessionState = { status: 'signed_out', lastSignOut: null };

const toSessionState = (restored: RestoreResult): SessionState => {
  switch (restored.status) {
    case 'signed_in':
      return { status: 'signed_in', identity: restored.identity };
    case 'unverified':
      return { status: 'unverified' };
    case 'signed_out':
      return signedOut;
  }
};

type SessionProviderProps = {
  manager: SessionManager | null;
  children: ReactNode;
};

export const SessionProvider = ({ manager, children }: SessionProviderProps) => {
  const [state, setState] = useState<SessionState>(
    manager === null ? signedOut : { status: 'restoring' },
  );
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (manager === null) {
      return;
    }
    let active = true;
    manager
      .restore()
      .then((restored) => {
        if (!active) {
          return;
        }
        setState(toSessionState(restored));
      })
      .catch(() => {
        if (active) {
          setState({ status: 'unverified' });
        }
      });
    return () => {
      active = false;
    };
  }, [manager, attempt]);

  const value = useMemo<SessionValue>(
    () => ({
      state,
      signIn: async (signedIn) => {
        await manager?.remember(signedIn);
        setState({ status: 'signed_in', identity: signedIn.identity });
      },
      signOut: async () => {
        const result = manager === null ? 'local_only' : await manager.signOut();
        setState({ status: 'signed_out', lastSignOut: result });
      },
      retry: () => {
        setState({ status: 'restoring' });
        setAttempt((previous) => previous + 1);
      },
    }),
    [manager, state],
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
