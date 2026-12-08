import { fetchIdentity, logout, refreshSession, type Session } from '@/api/auth';
import { type Identity, operatorAccess } from '@/domain/access';
import { nextSessionStep } from '@/domain/session';
import { isRecord, stringField } from '@/lib/guards';

export type SessionStorage = {
  load: () => Promise<string | null>;
  save: (value: string) => Promise<void>;
  clear: () => Promise<void>;
};

export type SignedIn = {
  session: Session;
  identity: Identity;
};

export type RestoreResult =
  { status: 'signed_in'; identity: Identity } | { status: 'signed_out' } | { status: 'unverified' };

export type TokenResult =
  { ok: true; token: string } | { ok: false; reason: 'sign_in_required' | 'network' };

export type SignOutResult = 'revoked' | 'local_only' | 'expired';

type SessionManagerOptions = {
  apiUrl: string;
  storage: SessionStorage;
  now: () => Date;
};

const parseSession = (value: unknown): Session | null => {
  const accessToken = stringField(value, 'accessToken');
  const accessExpiresAt = stringField(value, 'accessExpiresAt');
  const refreshToken = stringField(value, 'refreshToken');
  const refreshExpiresAt = stringField(value, 'refreshExpiresAt');
  if (!accessToken || !accessExpiresAt || !refreshToken || !refreshExpiresAt) {
    return null;
  }
  return { accessToken, accessExpiresAt, refreshToken, refreshExpiresAt };
};

const parseIdentity = (value: unknown): Identity | null => {
  const reference = stringField(value, 'reference');
  const email = stringField(value, 'email');
  const role = stringField(value, 'role');
  const status = stringField(value, 'status');
  if (!reference || !email || !role || !status) {
    return null;
  }
  return { reference, email, role, status };
};

const parseStored = (raw: string): SignedIn | null => {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  const session = parseSession(isRecord(value) ? value.session : undefined);
  const identity = parseIdentity(isRecord(value) ? value.identity : undefined);
  return session && identity ? { session, identity } : null;
};

const signInRequired: TokenResult = { ok: false, reason: 'sign_in_required' };

export const createSessionManager = ({ apiUrl, storage, now }: SessionManagerOptions) => {
  let current: SignedIn | null = null;
  let forgotten = false;
  let pendingRenewal: Promise<TokenResult> | null = null;

  const forget = async () => {
    current = null;
    forgotten = true;
    await storage.clear();
  };

  const remember = async (signedIn: SignedIn) => {
    current = signedIn;
    forgotten = false;
    await storage.save(JSON.stringify(signedIn));
  };

  const loadCurrent = async (): Promise<SignedIn | null> => {
    if (current !== null || forgotten) {
      return current;
    }
    const raw = await storage.load();
    if (raw === null) {
      return null;
    }
    const signedIn = parseStored(raw);
    if (signedIn === null) {
      await forget();
      return null;
    }
    current = signedIn;
    return current;
  };

  const renew = async (signedIn: SignedIn): Promise<TokenResult> => {
    const renewed = await refreshSession(apiUrl, signedIn.session.refreshToken);
    if (renewed.ok) {
      await remember({ ...signedIn, session: renewed.session });
      return { ok: true, token: renewed.session.accessToken };
    }
    if (renewed.kind === 'unauthenticated') {
      await forget();
      return signInRequired;
    }
    return { ok: false, reason: 'network' };
  };

  const accessToken = async (): Promise<TokenResult> => {
    const signedIn = await loadCurrent();
    if (signedIn === null) {
      return signInRequired;
    }
    switch (nextSessionStep(signedIn.session, now())) {
      case 'use_access':
        return { ok: true, token: signedIn.session.accessToken };
      case 'sign_in':
        await forget();
        return signInRequired;
      case 'refresh':
        pendingRenewal ??= renew(signedIn).finally(() => {
          pendingRenewal = null;
        });
        return pendingRenewal;
    }
  };

  const restore = async (): Promise<RestoreResult> => {
    const token = await accessToken();
    if (!token.ok) {
      return token.reason === 'network' ? { status: 'unverified' } : { status: 'signed_out' };
    }
    const me = await fetchIdentity(apiUrl, token.token);
    if (!me.ok) {
      if (me.kind === 'unauthenticated' || me.kind === 'forbidden') {
        await forget();
        return { status: 'signed_out' };
      }
      return { status: 'unverified' };
    }
    const signedIn = current;
    if (signedIn === null || operatorAccess(me.identity) !== 'granted') {
      await forget();
      return { status: 'signed_out' };
    }
    await remember({ ...signedIn, identity: me.identity });
    return { status: 'signed_in', identity: me.identity };
  };

  const signOut = async (): Promise<SignOutResult> => {
    const signedIn = await loadCurrent();
    const outcome =
      signedIn === null ? 'revoked' : await logout(apiUrl, signedIn.session.accessToken);
    await forget();
    return outcome === 'revoked' ? 'revoked' : 'local_only';
  };

  return { restore, accessToken, signOut, remember, expire: forget };
};

export type SessionManager = ReturnType<typeof createSessionManager>;
