import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { fetchIdentity, login } from './auth';

const example = (name: string): unknown => {
  const file = join(__dirname, '..', '..', '..', 'backend', 'contracts', 'api', 'examples', name);
  const parsed: unknown = JSON.parse(readFileSync(file, 'utf8'));
  return typeof parsed === 'object' && parsed !== null && 'body' in parsed ? parsed.body : null;
};

const respond = (status: number, body: unknown) =>
  jest.spyOn(global, 'fetch').mockResolvedValue(new Response(JSON.stringify(body), { status }));

describe('auth api', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('reads the session of the published login example', async () => {
    respond(200, example('session-login.json'));

    expect(await login('https://api.example.test', 'operadora.a@tappy.example', 'secret')).toEqual({
      ok: true,
      session: {
        accessToken: 'synthetic-access-token-00000000000000000001',
        accessExpiresAt: '2026-11-30T18:15:00Z',
        refreshToken: 'synthetic-refresh-token-0000000000000000001',
        refreshExpiresAt: '2026-12-30T18:00:00Z',
      },
    });
  });

  it('reads the identity of the published example', async () => {
    respond(200, example('identity-me.json'));

    expect(await fetchIdentity('https://api.example.test', 'token')).toEqual({
      ok: true,
      identity: {
        reference: '0d3c5e1a-7b2f-4c8e-9a1d-000000000006',
        email: 'operadora.a@tappy.example',
        role: 'operator',
        status: 'active',
      },
    });
  });

  it('rejects answers that do not match the contract instead of trusting them', async () => {
    respond(200, { access_token: 42 });

    expect(await login('https://api.example.test', 'a@b.mx', 'x')).toEqual({
      ok: false,
      kind: 'malformed',
    });
  });

  it('passes API failures through unchanged', async () => {
    respond(401, { detail: 'Invalid credentials' });

    expect(await login('https://api.example.test', 'a@b.mx', 'x')).toEqual({
      ok: false,
      kind: 'unauthenticated',
      status: 401,
    });
  });
});
