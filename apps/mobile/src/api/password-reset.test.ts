import { confirmPasswordReset, requestPasswordReset } from './password-reset';

const apiUrl = 'https://api.example.test';

const answer = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const sentBody = (spy: jest.SpyInstance): unknown => {
  const init: unknown = spy.mock.calls[0]?.[1];
  const body = typeof init === 'object' && init !== null && 'body' in init ? init.body : undefined;
  return typeof body === 'string' ? JSON.parse(body) : undefined;
};

describe('password reset API', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('asks for a recovery link sending only the email', async () => {
    const fetchSpy = jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(answer(202, { detail: 'If the account exists, we sent a link' }));

    const result = await requestPasswordReset(apiUrl, 'operadora@tappy.example');

    expect(result).toEqual({ ok: true });
    expect(fetchSpy.mock.calls[0]?.[0]).toBe(`${apiUrl}/auth/password-reset/request`);
    expect(sentBody(fetchSpy)).toEqual({ email: 'operadora@tappy.example' });
  });

  it('reports a request that could not leave the phone', async () => {
    jest.spyOn(global, 'fetch').mockRejectedValue(new TypeError('Network request failed'));

    expect(await requestPasswordReset(apiUrl, 'operadora@tappy.example')).toEqual({
      ok: false,
      kind: 'network',
    });
  });

  it('names an address the server could not accept', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(answer(422, { detail: [{ loc: ['body', 'email'], msg: 'invalid' }] }));

    expect(await requestPasswordReset(apiUrl, 'operadora@')).toEqual({
      ok: false,
      kind: 'invalid_email',
    });
  });

  it('confirms a new password with the link token', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue(answer(204));

    const result = await confirmPasswordReset(apiUrl, 'token-abc', 'frase sintetica larga 2026');

    expect(result).toEqual({ ok: true });
    expect(fetchSpy.mock.calls[0]?.[0]).toBe(`${apiUrl}/auth/password-reset/confirm`);
    expect(sentBody(fetchSpy)).toEqual({
      token: 'token-abc',
      new_password: 'frase sintetica larga 2026',
    });
  });

  it('names an invalid, expired or reused link', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(answer(400, { detail: 'This link is invalid or has expired' }));

    expect(await confirmPasswordReset(apiUrl, 'used-token', 'frase sintetica larga 2026')).toEqual({
      ok: false,
      kind: 'invalid_link',
    });
  });

  it('names a password that does not meet the policy', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(answer(422, { detail: 'Password must have at least 12 characters' }));

    expect(await confirmPasswordReset(apiUrl, 'token-abc', 'corta')).toEqual({
      ok: false,
      kind: 'policy',
    });
  });
});
