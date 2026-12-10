import { fireEvent, screen } from 'expo-router/testing-library';

import { memorySessionStorage } from '@/test-utils/memory-session-storage';
import { renderApp, signedInStorage, testApiUrl } from '@/test-utils/render-app';

import { ForgotPasswordScreen } from './forgot-password-screen';
import { LoginScreen } from './login-screen';
import { PasswordResetScreen } from './password-reset-screen';

const apiUrl = testApiUrl;
const email = 'operadora@tappy.example';
const newPassword = 'frase sintetica larga 2026';

const answer = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const operator = { reference: 'ref-a', email, role: 'operator', status: 'active' };

const signedInServer = async (input: RequestInfo | URL): Promise<Response> => {
  const path = String(input).replace(apiUrl, '');
  if (path === '/auth/me') {
    return answer(200, operator);
  }
  return path === '/auth/password-reset/confirm'
    ? answer(204)
    : answer(401, { detail: 'Not authenticated' });
};

const LoginRoute = () => <LoginScreen apiUrl={apiUrl} />;
const ForgotRoute = () => <ForgotPasswordScreen apiUrl={apiUrl} />;
const ResetWithToken = () => <PasswordResetScreen apiUrl={apiUrl} token="token-abc" />;
const ResetWithoutToken = () => <PasswordResetScreen apiUrl={apiUrl} token={null} />;

const recoveryRoutes = (reset = ResetWithToken) => ({
  login: LoginRoute,
  'forgot-password': ForgotRoute,
  'password-reset': reset,
});

const openForgot = () =>
  renderApp(recoveryRoutes(), { initialUrl: '/forgot-password', storage: memorySessionStorage() });

const openReset = (reset = ResetWithToken, storage = memorySessionStorage()) =>
  renderApp(recoveryRoutes(reset), { initialUrl: '/password-reset', storage });

const requestLink = async (address: string) => {
  await fireEvent.changeText(screen.getByTestId('forgot-email'), address);
  await fireEvent.press(screen.getByTestId('forgot-submit'));
};

const choosePassword = async (password: string, confirmation = password) => {
  await fireEvent.changeText(screen.getByTestId('reset-password'), password);
  await fireEvent.changeText(screen.getByTestId('reset-confirmation'), confirmation);
  await fireEvent.press(screen.getByTestId('reset-submit'));
};

describe('password recovery', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('opens recovery from the login screen', async () => {
    await renderApp(recoveryRoutes(), { initialUrl: '/login', storage: memorySessionStorage() });

    await fireEvent.press(screen.getByTestId('login-forgot'));

    expect(await screen.findByTestId('forgot-email')).toBeOnTheScreen();
    expect(screen).toHavePathname('/forgot-password');
  });

  it('lays out recovery like the Pen form and goes back to login from its header', async () => {
    await renderApp(recoveryRoutes(), { initialUrl: '/login', storage: memorySessionStorage() });
    await fireEvent.press(screen.getByTestId('login-forgot'));

    expect(screen.getByTestId('forgot-band')).toHaveStyle({ paddingTop: 50 });
    expect(screen.getByTestId('forgot-title')).toHaveStyle({ fontSize: 30 });
    expect(screen.getByTestId('forgot-email')).toHaveStyle({ minHeight: 56, borderWidth: 1 });

    await fireEvent.press(screen.getByTestId('forgot-back'));

    expect(screen).toHavePathname('/login');
  });

  it.each([
    ['an existing account', email],
    ['an unknown account', 'nadie@tappy.example'],
  ])('answers the same for %s without repeating the address', async (_case, address) => {
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(answer(202, { detail: 'If the account exists, we sent a link' }));
    await openForgot();

    await requestLink(address);

    const sent = await screen.findByTestId('forgot-sent');
    expect(sent).toHaveTextContent(/Si el correo tiene una cuenta/);
    expect(sent).not.toHaveTextContent(address);
    expect(screen.queryByTestId('forgot-email')).not.toBeOnTheScreen();
  });

  it('keeps the address when the request cannot leave the phone', async () => {
    jest.spyOn(global, 'fetch').mockRejectedValue(new TypeError('Network request failed'));
    await openForgot();

    await requestLink(email);

    expect(await screen.findByTestId('forgot-error')).toHaveTextContent(/conexión/);
    expect(screen.getByTestId('forgot-email')).toHaveDisplayValue(email);
  });

  it('asks for a complete address when the server rejects its format', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(
        answer(422, { detail: [{ loc: ['body', 'email'], msg: 'value is not a valid email' }] }),
      );
    await openForgot();

    await requestLink('operadora@');

    expect(await screen.findByTestId('forgot-error')).toHaveTextContent(/correo completo/);
    expect(screen.getByTestId('forgot-email')).toHaveDisplayValue('operadora@');
  });

  it('lays out the new password like the Pen form and leaves for login from its header', async () => {
    await openReset();

    expect(screen.getByTestId('reset-band')).toHaveStyle({ paddingTop: 50 });
    expect(screen.getByTestId('reset-title')).toHaveTextContent('Contraseña nueva');
    expect(screen.getByTestId('reset-policy')).toHaveTextContent(/Mínimo 12 caracteres/);
    expect(screen.getByTestId('reset-password')).toHaveStyle({ minHeight: 56, borderWidth: 1 });

    await fireEvent.press(screen.getByTestId('reset-back'));

    expect(screen).toHavePathname('/login');
  });

  it('refuses a missing or tampered link without calling the server', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');
    await openReset(ResetWithoutToken);

    expect(screen.getByTestId('reset-invalid')).toHaveTextContent(/no es válido/);
    expect(screen.queryByTestId('reset-password')).not.toBeOnTheScreen();
    expect(fetchSpy).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('reset-request-new'));

    expect(screen).toHavePathname('/forgot-password');
  });

  it('asks again when the confirmation does not match without calling the server', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');
    await openReset();

    await choosePassword(newPassword, 'otra frase distinta 2026');

    expect(screen.getByTestId('reset-error')).toHaveTextContent(/no coinciden/);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('changes the password, signs out of this phone and sends the operator to login', async () => {
    jest.spyOn(global, 'fetch').mockImplementation(signedInServer);
    const storage = signedInStorage(email);
    await openReset(ResetWithToken, storage);

    await choosePassword(newPassword);

    expect(await screen.findByTestId('reset-done')).toHaveTextContent(/Contraseña actualizada/);
    expect(storage.value).toBeNull();

    await fireEvent.press(screen.getByTestId('reset-login'));

    expect(screen).toHavePathname('/login');
  });

  it('confirms the change even when this phone cannot forget its session', async () => {
    jest.spyOn(global, 'fetch').mockImplementation(signedInServer);
    const storage = signedInStorage(email);
    storage.clear = async () => {
      throw new Error('Keychain unavailable');
    };
    await openReset(ResetWithToken, storage);

    await choosePassword(newPassword);

    expect(await screen.findByTestId('reset-done')).toBeOnTheScreen();
  });

  it('explains an expired, reused or rejected link and offers a new one', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(answer(400, { detail: 'This link is invalid or has expired' }));
    await openReset();

    await choosePassword(newPassword);

    expect(await screen.findByTestId('reset-invalid')).toHaveTextContent(/vencido/);
    expect(screen.getByTestId('reset-request-new')).toBeOnTheScreen();
  });

  it('keeps the link usable when the password does not meet the policy', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(answer(422, { detail: 'Password is too common' }))
      .mockResolvedValueOnce(answer(204));
    await openReset();

    await choosePassword('password1234');

    expect(await screen.findByTestId('reset-error')).toHaveTextContent(/12 caracteres/);

    await choosePassword(newPassword);

    expect(await screen.findByTestId('reset-done')).toBeOnTheScreen();
  });

  it('says the password did not change when the phone is offline', async () => {
    jest.spyOn(global, 'fetch').mockRejectedValue(new TypeError('Network request failed'));
    await openReset();

    await choosePassword(newPassword);

    expect(await screen.findByTestId('reset-error')).toHaveTextContent(/no cambió/);
    expect(screen.getByTestId('reset-password')).toBeOnTheScreen();
  });
});
