import type { Identity } from '@/domain/access';
import type { StoredSession } from '@/domain/session';
import { stringField } from '@/lib/guards';

import { type ApiFailure, requestJson } from './http';

export type Session = StoredSession & {
  accessToken: string;
  refreshToken: string;
};

type Malformed = { ok: false; kind: 'malformed' };

export type SessionResult = { ok: true; session: Session } | ApiFailure | Malformed;

export type IdentityResult = { ok: true; identity: Identity } | ApiFailure | Malformed;

const malformed: Malformed = { ok: false, kind: 'malformed' };

const parseSession = (data: unknown): Session | null => {
  const accessToken = stringField(data, 'access_token');
  const accessExpiresAt = stringField(data, 'expires_at');
  const refreshToken = stringField(data, 'refresh_token');
  const refreshExpiresAt = stringField(data, 'refresh_expires_at');
  if (!accessToken || !accessExpiresAt || !refreshToken || !refreshExpiresAt) {
    return null;
  }
  return { accessToken, accessExpiresAt, refreshToken, refreshExpiresAt };
};

const parseIdentity = (data: unknown): Identity | null => {
  const reference = stringField(data, 'reference');
  const email = stringField(data, 'email');
  const role = stringField(data, 'role');
  const status = stringField(data, 'status');
  if (!reference || !email || !role || !status) {
    return null;
  }
  return { reference, email, role, status };
};

const toSessionResult = (result: Awaited<ReturnType<typeof requestJson>>): SessionResult => {
  if (!result.ok) {
    return result;
  }
  const session = parseSession(result.data);
  return session === null ? malformed : { ok: true, session };
};

export const login = async (
  baseUrl: string,
  email: string,
  password: string,
): Promise<SessionResult> =>
  toSessionResult(
    await requestJson(baseUrl, { method: 'POST', path: '/auth/login', body: { email, password } }),
  );

export const fetchIdentity = async (
  baseUrl: string,
  accessToken: string,
): Promise<IdentityResult> => {
  const result = await requestJson(baseUrl, { method: 'GET', path: '/auth/me', accessToken });
  if (!result.ok) {
    return result;
  }
  const identity = parseIdentity(result.data);
  return identity === null ? malformed : { ok: true, identity };
};

export type LogoutResult = 'revoked' | 'unreachable';

export const logout = async (baseUrl: string, accessToken: string): Promise<LogoutResult> => {
  const result = await requestJson(baseUrl, { method: 'POST', path: '/auth/logout', accessToken });
  return result.ok || result.kind === 'unauthenticated' ? 'revoked' : 'unreachable';
};

export const refreshSession = async (
  baseUrl: string,
  refreshToken: string,
): Promise<SessionResult> =>
  toSessionResult(
    await requestJson(baseUrl, {
      method: 'POST',
      path: '/auth/refresh',
      body: { refresh_token: refreshToken },
    }),
  );
