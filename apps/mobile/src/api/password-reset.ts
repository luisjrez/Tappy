import { requestJson } from './http';

export type ResetRequestFailure = 'invalid_email' | 'network' | 'unavailable';

export type ResetRequestResult = { ok: true } | { ok: false; kind: ResetRequestFailure };

export type ResetConfirmFailure = 'invalid_link' | 'policy' | 'network' | 'unavailable';

export type ResetConfirmResult = { ok: true } | { ok: false; kind: ResetConfirmFailure };

export const requestPasswordReset = async (
  baseUrl: string,
  email: string,
): Promise<ResetRequestResult> => {
  const result = await requestJson(baseUrl, {
    method: 'POST',
    path: '/auth/password-reset/request',
    body: { email },
  });
  if (result.ok) {
    return { ok: true };
  }
  if (result.kind === 'invalid') {
    return { ok: false, kind: 'invalid_email' };
  }
  return { ok: false, kind: result.kind === 'network' ? 'network' : 'unavailable' };
};

export const confirmPasswordReset = async (
  baseUrl: string,
  token: string,
  newPassword: string,
): Promise<ResetConfirmResult> => {
  const result = await requestJson(baseUrl, {
    method: 'POST',
    path: '/auth/password-reset/confirm',
    body: { token, new_password: newPassword },
  });
  if (result.ok) {
    return { ok: true };
  }
  if (result.kind === 'network') {
    return { ok: false, kind: 'network' };
  }
  if (result.kind === 'invalid') {
    return { ok: false, kind: 'policy' };
  }
  if (result.kind === 'server' && result.status === 400) {
    return { ok: false, kind: 'invalid_link' };
  }
  return { ok: false, kind: 'unavailable' };
};
