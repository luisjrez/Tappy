import { signInOperator } from './sign-in';

const session = {
  access_token: 'access-1',
  token_type: 'bearer',
  expires_at: '2026-12-08T18:15:00Z',
  refresh_token: 'refresh-1',
  refresh_expires_at: '2027-01-07T18:00:00Z',
};

const identity = (role: string, status = 'active') => ({
  reference: 'ref-1',
  email: 'operadora@tappy.example',
  role,
  status,
});

const answer = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('signInOperator', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('signs in an active operator with the identity confirmed by the server', async () => {
    const fetchSpy = jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(answer(200, session))
      .mockResolvedValueOnce(answer(200, identity('operator')));

    const result = await signInOperator(
      'https://api.example.test',
      'operadora@tappy.example',
      'pw',
    );

    expect(result).toEqual({
      ok: true,
      session: {
        accessToken: 'access-1',
        accessExpiresAt: '2026-12-08T18:15:00Z',
        refreshToken: 'refresh-1',
        refreshExpiresAt: '2027-01-07T18:00:00Z',
      },
      identity: identity('operator'),
    });
    const meHeaders = new Headers(fetchSpy.mock.calls[1][1]?.headers);
    expect(fetchSpy.mock.calls[1][0]).toBe('https://api.example.test/auth/me');
    expect(meHeaders.get('Authorization')).toBe('Bearer access-1');
    expect(JSON.stringify(result)).not.toContain('pw');
  });

  it('denies an admin even with valid credentials and revokes the issued session', async () => {
    const fetchSpy = jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(answer(200, session))
      .mockResolvedValueOnce(answer(200, identity('admin')))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    const result = await signInOperator('https://api.example.test', 'admin@tappy.example', 'pw');

    expect(result).toEqual({
      ok: false,
      feedback: {
        general:
          'Esta cuenta no puede cobrar desde la app. Pide acceso de operador a tu administrador.',
        fields: {},
      },
    });
    expect(fetchSpy.mock.calls[2][0]).toBe('https://api.example.test/auth/logout');
    expect(fetchSpy.mock.calls[2][1]?.method).toBe('POST');
    expect(new Headers(fetchSpy.mock.calls[2][1]?.headers).get('Authorization')).toBe(
      'Bearer access-1',
    );
  });

  it('turns a rejected login into safe feedback without asking for the identity', async () => {
    const fetchSpy = jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(answer(401, { detail: 'Invalid credentials' }));

    const result = await signInOperator('https://api.example.test', 'x@tappy.example', 'bad');

    expect(result).toEqual({
      ok: false,
      feedback: { general: 'Correo o contraseña incorrectos.', fields: {} },
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});
