import { useQueryClient } from '@tanstack/react-query';
import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from 'react';

import { ApiProblem } from '@/api/problem';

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
  apiUrl: string | null;
  storageScope: string;
  authorizedToken: () => Promise<string>;
  expireSession: () => Promise<void>;
  authorizedCall: <R extends { ok: boolean }>(call: (token: string) => Promise<R>) => Promise<R>;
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
  apiUrl: string | null;
  storageScope: string;
  children: ReactNode;
};

export const SessionProvider = ({
  manager,
  apiUrl,
  storageScope,
  children,
}: SessionProviderProps) => {
  const queryClient = useQueryClient();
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

  const value = useMemo<SessionValue>(() => {
    const endSession = async (reason: SignOutResult) => {
      await manager?.expire();
      queryClient.clear();
      setState((current) =>
        current.status === 'signed_out' ? current : { status: 'signed_out', lastSignOut: reason },
      );
    };
    const authorizedToken = async () => {
      const token = await manager?.accessToken();
      if (token?.ok) {
        return token.token;
      }
      if (token?.reason === 'network') {
        throw new ApiProblem({ ok: false, kind: 'network' });
      }
      await endSession('expired');
      throw new ApiProblem({ ok: false, kind: 'session_ended' });
    };
    return {
      state,
      apiUrl,
      storageScope,
      authorizedToken,
      expireSession: () => endSession('expired'),
      authorizedCall: async (call) => {
        const result = await call(await authorizedToken());
        if (!result.ok && 'kind' in result && result.kind === 'unauthenticated') {
          await endSession('expired');
          throw new ApiProblem({ ok: false, kind: 'session_ended' });
        }
        return result;
      },
      signIn: async (signedIn) => {
        queryClient.clear();
        await manager?.remember(signedIn);
        setState({ status: 'signed_in', identity: signedIn.identity });
      },
      signOut: async () => {
        const result = manager === null ? 'local_only' : await manager.signOut();
        queryClient.clear();
        setState({ status: 'signed_out', lastSignOut: result });
      },
      retry: () => {
        setState({ status: 'restoring' });
        setAttempt((previous) => previous + 1);
      },
    };
  }, [apiUrl, manager, queryClient, state, storageScope]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
};

export const useSession = (): SessionValue => {
  const value = useContext(SessionContext);
  if (value === null) {
    throw new Error('useSession must be used inside SessionProvider');
  }
  return value;
};
