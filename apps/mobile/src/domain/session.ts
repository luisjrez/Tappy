export type StoredSession = {
  accessExpiresAt: string;
  refreshExpiresAt: string;
};

export type SessionStep = 'use_access' | 'refresh' | 'sign_in';

const refreshMarginMs = 30_000;

export const nextSessionStep = (session: StoredSession | null, now: Date): SessionStep => {
  if (session === null || now.getTime() >= Date.parse(session.refreshExpiresAt)) {
    return 'sign_in';
  }
  if (now.getTime() >= Date.parse(session.accessExpiresAt) - refreshMarginMs) {
    return 'refresh';
  }
  return 'use_access';
};
