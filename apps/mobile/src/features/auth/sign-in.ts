import { fetchIdentity, login, logout, type Session } from '@/api/auth';
import { type Identity, operatorAccess } from '@/domain/access';

import { type LoginFeedback, loginFeedback } from './login-feedback';

export type SignInResult =
  { ok: true; session: Session; identity: Identity } | { ok: false; feedback: LoginFeedback };

export const signInOperator = async (
  apiUrl: string,
  email: string,
  password: string,
): Promise<SignInResult> => {
  const signedIn = await login(apiUrl, email, password);
  if (!signedIn.ok) {
    return { ok: false, feedback: loginFeedback(signedIn) };
  }
  const me = await fetchIdentity(apiUrl, signedIn.session.accessToken);
  if (!me.ok) {
    return { ok: false, feedback: loginFeedback(me) };
  }
  const access = operatorAccess(me.identity);
  if (access !== 'granted') {
    await logout(apiUrl, signedIn.session.accessToken);
    return { ok: false, feedback: loginFeedback(access) };
  }
  return { ok: true, session: signedIn.session, identity: me.identity };
};
