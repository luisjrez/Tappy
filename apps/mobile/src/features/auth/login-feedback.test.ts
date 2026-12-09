import { loginFeedback } from './login-feedback';

describe('loginFeedback', () => {
  it('never reveals whether the email exists', () => {
    expect(loginFeedback({ ok: false, kind: 'unauthenticated', status: 401 })).toEqual({
      general: 'Correo o contraseña incorrectos.',
      fields: {},
    });
  });

  it('points invalid fields to their inputs', () => {
    expect(
      loginFeedback({ ok: false, kind: 'invalid', status: 422, fields: ['email', 'password'] }),
    ).toEqual({
      general: null,
      fields: { email: 'Escribe tu correo completo.', password: 'Escribe tu contraseña.' },
    });
  });

  it('explains why an admin or inactive account cannot charge', () => {
    expect(loginFeedback('not_operator').general).toBe(
      'Esta cuenta no puede cobrar desde la app. Pide acceso de operador a tu administrador.',
    );
    expect(loginFeedback('inactive').general).toBe(
      'Esta cuenta está desactivada. Pide ayuda a tu administrador.',
    );
  });

  it('offers a recoverable message without connection', () => {
    expect(loginFeedback({ ok: false, kind: 'network' }).general).toBe(
      'No pudimos conectar con Tappy. Revisa tu internet e intenta de nuevo.',
    );
  });

  it('shows the support reference of an unexpected error', () => {
    expect(
      loginFeedback({ ok: false, kind: 'server', status: 500, reference: 'req-ABC12345' }).general,
    ).toBe(
      'Algo salió mal de nuestro lado. Si escribes a soporte, menciona la referencia req-ABC12345.',
    );
    expect(loginFeedback({ ok: false, kind: 'server', status: 503, reference: null }).general).toBe(
      'Algo salió mal de nuestro lado. Intenta de nuevo en unos minutos.',
    );
  });

  it('asks to wait when there were too many attempts', () => {
    expect(
      loginFeedback({ ok: false, kind: 'quota', status: 429, retryAfterSeconds: 30 }).general,
    ).toBe('Demasiados intentos. Espera 30 segundos y vuelve a intentar.');
  });
});
