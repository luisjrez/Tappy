import { createSessionManager, type SessionStorage } from './session-manager';

const apiUrl = 'https://api.example.test';
const now = new Date('2026-12-08T12:00:00Z');

const memoryStorage = (
  initial: string | null = null,
): SessionStorage & { value: string | null } => {
  const store = {
    value: initial,
    load: async () => store.value,
    save: async (value: string) => {
      store.value = value;
    },
    clear: async () => {
      store.value = null;
    },
  };
  return store;
};

const identity = {
  reference: 'ref-a',
  email: 'operadora.a@tappy.example',
  role: 'operator',
  status: 'active',
};

const stored = (accessExpiresAt: string, refreshExpiresAt = '2027-01-07T12:00:00Z') =>
  JSON.stringify({
    session: {
      accessToken: 'access-1',
      accessExpiresAt,
      refreshToken: 'refresh-1',
      refreshExpiresAt,
    },
    identity,
  });

const answer = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const rotated = {
  access_token: 'access-2',
  token_type: 'bearer',
  expires_at: '2026-12-08T12:15:00Z',
  refresh_token: 'refresh-2',
  refresh_expires_at: '2027-01-07T12:00:00Z',
};

const manager = (storage: SessionStorage) =>
  createSessionManager({ apiUrl, storage, now: () => now });

describe('session manager', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('restores a stored session only after the server confirms the identity', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValueOnce(answer(200, identity));

    const result = await manager(memoryStorage(stored('2026-12-08T12:10:00Z'))).restore();

    expect(result).toEqual({ status: 'signed_in', identity });
    expect(fetchSpy.mock.calls[0][0]).toBe(`${apiUrl}/auth/me`);
    expect(new Headers(fetchSpy.mock.calls[0][1]?.headers).get('Authorization')).toBe(
      'Bearer access-1',
    );
  });

  it('renews an expired access token before verifying and keeps the rotated pair', async () => {
    const storage = memoryStorage(stored('2026-12-08T11:00:00Z'));
    const fetchSpy = jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(answer(200, rotated))
      .mockResolvedValueOnce(answer(200, identity));

    const result = await manager(storage).restore();

    expect(result.status).toBe('signed_in');
    expect(fetchSpy.mock.calls.map(([url]) => url)).toEqual([
      `${apiUrl}/auth/refresh`,
      `${apiUrl}/auth/me`,
    ]);
    expect(storage.value).toContain('access-2');
    expect(storage.value).not.toContain('refresh-1');
  });

  it('forgets a session whose refresh token expired without calling the server', async () => {
    const storage = memoryStorage(stored('2026-12-08T11:00:00Z', '2026-12-08T11:30:00Z'));
    const fetchSpy = jest.spyOn(global, 'fetch');

    expect(await manager(storage).restore()).toEqual({ status: 'signed_out' });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(storage.value).toBeNull();
  });

  it('forgets a session the server rejects', async () => {
    const storage = memoryStorage(stored('2026-12-08T12:10:00Z'));
    jest.spyOn(global, 'fetch').mockResolvedValueOnce(answer(401, { detail: 'Invalid token' }));

    expect(await manager(storage).restore()).toEqual({ status: 'signed_out' });
    expect(storage.value).toBeNull();
  });

  it('does not show a session it could not verify while offline, but keeps it to retry', async () => {
    const storage = memoryStorage(stored('2026-12-08T12:10:00Z'));
    jest.spyOn(global, 'fetch').mockRejectedValueOnce(new TypeError('Network request failed'));

    expect(await manager(storage).restore()).toEqual({ status: 'unverified' });
    expect(storage.value).not.toBeNull();
  });

  it('ignores stored data that is not a session', async () => {
    const storage = memoryStorage('{"session":{"accessToken":1}}');

    expect(await manager(storage).restore()).toEqual({ status: 'signed_out' });
    expect(storage.value).toBeNull();
  });

  it('shares one renewal between simultaneous requests', async () => {
    const sessions = manager(memoryStorage(stored('2026-12-08T11:00:00Z')));
    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue(answer(200, rotated));

    const tokens = await Promise.all([
      sessions.accessToken(),
      sessions.accessToken(),
      sessions.accessToken(),
    ]);

    expect(tokens).toEqual([
      { ok: true, token: 'access-2' },
      { ok: true, token: 'access-2' },
      { ok: true, token: 'access-2' },
    ]);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('requires signing in again when the renewal is rejected, without retrying in a loop', async () => {
    const storage = memoryStorage(stored('2026-12-08T11:00:00Z'));
    const sessions = manager(storage);
    const fetchSpy = jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(answer(401, { detail: 'Invalid refresh token' }));

    expect(await sessions.accessToken()).toEqual({ ok: false, reason: 'sign_in_required' });
    expect(await sessions.accessToken()).toEqual({ ok: false, reason: 'sign_in_required' });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(storage.value).toBeNull();
  });

  it('revokes the session on the server when signing out online', async () => {
    const storage = memoryStorage(stored('2026-12-08T12:10:00Z'));
    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValueOnce(answer(204));

    expect(await manager(storage).signOut()).toBe('revoked');
    expect(fetchSpy.mock.calls[0][0]).toBe(`${apiUrl}/auth/logout`);
    expect(storage.value).toBeNull();
  });

  it('signs out locally and says so when the server cannot be reached', async () => {
    const storage = memoryStorage(stored('2026-12-08T12:10:00Z'));
    jest.spyOn(global, 'fetch').mockRejectedValueOnce(new TypeError('Network request failed'));

    expect(await manager(storage).signOut()).toBe('local_only');
    expect(storage.value).toBeNull();
  });

  it('remembers a new sign in', async () => {
    const storage = memoryStorage();
    await manager(storage).remember({
      session: {
        accessToken: 'access-b',
        accessExpiresAt: '2026-12-08T12:15:00Z',
        refreshToken: 'refresh-b',
        refreshExpiresAt: '2027-01-07T12:00:00Z',
      },
      identity: { ...identity, reference: 'ref-b', email: 'b@tappy.example' },
    });

    expect(storage.value).toContain('refresh-b');
    expect(storage.value).toContain('b@tappy.example');
  });
});
