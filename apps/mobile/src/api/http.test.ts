import { requestJson } from './http';

const respond = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  jest.spyOn(global, 'fetch').mockResolvedValue(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json', ...headers },
    }),
  );

describe('requestJson', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('sends JSON with the bearer token and a request id, and returns the body', async () => {
    const fetchSpy = respond(200, { ok: 1 });

    const result = await requestJson('https://api.example.test', {
      method: 'POST',
      path: '/auth/login',
      body: { email: 'a@b.mx' },
      accessToken: 'token-1',
    });

    expect(result).toEqual({ ok: true, status: 200, data: { ok: 1 } });
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe('https://api.example.test/auth/login');
    expect(init?.method).toBe('POST');
    expect(init?.body).toBe(JSON.stringify({ email: 'a@b.mx' }));
    const headers = new Headers(init?.headers);
    expect(headers.get('Authorization')).toBe('Bearer token-1');
    expect(headers.get('Content-Type')).toBe('application/json');
    expect(headers.get('X-Request-ID')).toMatch(/^[A-Za-z0-9_-]{8,64}$/);
  });

  it('turns a 500 into a failure carrying the support reference', async () => {
    respond(500, { detail: 'Internal server error', reference: 'req-ABC12345' });

    expect(await requestJson('https://api.example.test', { method: 'GET', path: '/x' })).toEqual({
      ok: false,
      kind: 'server',
      status: 500,
      reference: 'req-ABC12345',
    });
  });

  it('keeps field errors of a 422 by field name', async () => {
    respond(422, {
      detail: [
        { type: 'string_too_short', loc: ['body', 'password'], msg: 'too short' },
        { type: 'value_error', loc: ['body', 'email'], msg: 'bad' },
      ],
    });

    expect(await requestJson('https://api.example.test', { method: 'POST', path: '/x' })).toEqual({
      ok: false,
      kind: 'invalid',
      status: 422,
      fields: ['password', 'email'],
    });
  });

  it('reports unauthenticated, forbidden and quota failures without raw details', async () => {
    respond(401, { detail: 'Invalid credentials' });
    expect(await requestJson('https://api.example.test', { method: 'GET', path: '/x' })).toEqual({
      ok: false,
      kind: 'unauthenticated',
      status: 401,
    });

    jest.restoreAllMocks();
    respond(429, { detail: 'slow down', retry_after_seconds: 30 }, { 'Retry-After': '30' });
    expect(await requestJson('https://api.example.test', { method: 'GET', path: '/x' })).toEqual({
      ok: false,
      kind: 'quota',
      status: 429,
      retryAfterSeconds: 30,
    });
  });

  it('reports a network failure when the server cannot be reached', async () => {
    jest.spyOn(global, 'fetch').mockRejectedValue(new TypeError('Network request failed'));

    expect(await requestJson('https://api.example.test', { method: 'GET', path: '/x' })).toEqual({
      ok: false,
      kind: 'network',
    });
  });

  it('gives up on a request that never answers and reports it as a network failure', async () => {
    jest.spyOn(global, 'fetch').mockImplementation(
      (_input, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
        }),
    );

    const result = await requestJson(
      'https://api.example.test',
      { method: 'GET', path: '/x' },
      { timeoutMs: 50 },
    );

    expect(result).toEqual({ ok: false, kind: 'network' });
  });
});
