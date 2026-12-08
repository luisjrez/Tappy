import { nextSessionStep } from './session';

const session = {
  accessExpiresAt: '2026-12-08T12:00:00Z',
  refreshExpiresAt: '2026-12-09T12:00:00Z',
};

describe('nextSessionStep', () => {
  it('keeps using the access token while it is valid with a safety margin', () => {
    expect(nextSessionStep(session, new Date('2026-12-08T11:58:00Z'))).toBe('use_access');
  });

  it('refreshes once the access token is about to expire', () => {
    expect(nextSessionStep(session, new Date('2026-12-08T11:59:31Z'))).toBe('refresh');
  });

  it('asks to sign in again when the refresh token has expired', () => {
    expect(nextSessionStep(session, new Date('2026-12-09T12:00:00Z'))).toBe('sign_in');
  });

  it('asks to sign in when there is no stored session', () => {
    expect(nextSessionStep(null, new Date('2026-12-08T11:00:00Z'))).toBe('sign_in');
  });
});
