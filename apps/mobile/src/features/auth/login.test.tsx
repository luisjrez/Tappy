import { fireEvent, screen, waitFor } from 'expo-router/testing-library';
import { TextInput } from 'react-native';

import { memorySessionStorage } from '@/test-utils/memory-session-storage';
import { renderApp, testApiUrl } from '@/test-utils/render-app';

import { HomeScreen } from '../home/home-screen';
import { WelcomeScreen } from '../welcome/welcome-screen';
import { LoginScreen } from './login-screen';

const apiUrl = testApiUrl;

const answer = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const session = {
  access_token: 'access-1',
  token_type: 'bearer',
  expires_at: '2026-12-08T18:15:00Z',
  refresh_token: 'refresh-1',
  refresh_expires_at: '2027-01-07T18:00:00Z',
};

const operator = {
  reference: 'ref-1',
  email: 'operadora@tappy.example',
  role: 'operator',
  status: 'active',
};

const renderLogin = () =>
  renderApp(
    { index: () => <LoginScreen apiUrl={apiUrl} /> },
    { initialUrl: '/', storage: memorySessionStorage() },
  );

const openLogin = () =>
  renderApp(
    {
      login: () => <LoginScreen apiUrl={apiUrl} />,
      home: () => <HomeScreen />,
    },
    { initialUrl: '/login', storage: memorySessionStorage() },
  );

const fillAndSubmit = async (email: string, password: string) => {
  await fireEvent.changeText(screen.getByTestId('login-email'), email);
  await fireEvent.changeText(screen.getByTestId('login-password'), password);
  await fireEvent.press(screen.getByTestId('login-submit'));
};

describe('login', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('lets an active operator in and shows the identity confirmed by the server', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(answer(200, session))
      .mockResolvedValueOnce(answer(200, operator));
    await openLogin();

    await fillAndSubmit('operadora@tappy.example', 'secreta-123');

    expect(await screen.findByTestId('home-profile')).toHaveProp(
      'accessibilityLabel',
      expect.stringMatching(/operadora@tappy\.example/),
    );
    expect(screen).toHavePathname('/home');
  });

  it('keeps the form and explains why an admin cannot charge', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(answer(200, session))
      .mockResolvedValueOnce(answer(200, { ...operator, role: 'admin' }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    await openLogin();

    await fillAndSubmit('admin@tappy.example', 'secreta-123');

    expect(await screen.findByTestId('login-error')).toHaveTextContent(
      'Esta cuenta no puede cobrar desde la app. Pide acceso de operador a tu administrador.',
    );
    expect(screen).toHavePathname('/login');
  });

  it('recovers after a network failure without retyping the email and clears the password', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockRejectedValueOnce(new TypeError('Network request failed'))
      .mockResolvedValueOnce(answer(200, session))
      .mockResolvedValueOnce(answer(200, operator));
    await openLogin();

    await fillAndSubmit('operadora@tappy.example', 'secreta-123');

    expect(await screen.findByTestId('login-error')).toHaveTextContent(
      'No pudimos conectar con Tappy. Revisa tu internet e intenta de nuevo.',
    );
    expect(screen.getByTestId('login-email')).toHaveProp('value', 'operadora@tappy.example');
    expect(screen.getByTestId('login-password')).toHaveProp('value', '');

    await fireEvent.changeText(screen.getByTestId('login-password'), 'secreta-123');
    await fireEvent.press(screen.getByTestId('login-submit'));

    expect(await screen.findByTestId('home-profile')).toBeOnTheScreen();
  });

  it('moves from the email to the password with the keyboard', async () => {
    const focus = jest.spyOn(TextInput.prototype, 'focus');
    await openLogin();

    await fireEvent(screen.getByTestId('login-email'), 'submitEditing');

    expect(focus.mock.contexts.map((input) => input.props.testID)).toEqual(['login-password']);
  });

  it('marks invalid fields next to their inputs', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValueOnce(
      answer(422, {
        detail: [{ type: 'string_too_short', loc: ['body', 'password'], msg: 'x' }],
      }),
    );
    await openLogin();

    await fillAndSubmit('operadora@tappy.example', 'x');

    expect(await screen.findByTestId('login-password-error')).toHaveTextContent(
      'Escribe tu contraseña.',
    );
    expect(screen.queryByTestId('login-error')).toBeNull();
  });

  it('shows the support reference of an unexpected error', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(
        answer(500, { detail: 'Internal server error', reference: 'req-ABC12345' }),
      );
    await openLogin();

    await fillAndSubmit('operadora@tappy.example', 'secreta-123');

    expect(await screen.findByTestId('login-error')).toHaveTextContent(/req-ABC12345/);
  });

  it('lays out the form like the Pen with a brand header and outlined fields', async () => {
    await renderLogin();

    expect(screen.getByTestId('login-band')).toHaveStyle({
      backgroundColor: '#185C46',
      paddingTop: 50,
    });
    expect(screen.getByTestId('login-band-deco')).toHaveStyle({ top: 80 });
    expect(screen.getByTestId('login-title')).toHaveStyle({ fontSize: 30, letterSpacing: -0.6 });
    expect(screen.getByTestId('login-back')).toHaveProp('accessibilityLabel', 'Volver');
    expect(screen.getByTestId('login-email')).toHaveStyle({
      minHeight: 56,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: '#D5DDD5',
      backgroundColor: '#FFFFFF',
    });
    expect(screen.getByTestId('login-forgot')).toHaveStyle({
      backgroundColor: '#FFFFFF',
      borderColor: '#D5DDD5',
    });
  });

  it('outlines the field being typed in with the brand color', async () => {
    await renderLogin();

    await fireEvent(screen.getByTestId('login-email'), 'focus');
    expect(screen.getByTestId('login-email')).toHaveStyle({
      borderWidth: 2,
      borderColor: '#185C46',
    });
    await fireEvent(screen.getByTestId('login-email'), 'blur');
    expect(screen.getByTestId('login-email')).toHaveStyle({ borderWidth: 1 });
  });

  it('goes back to the welcome from its own header', async () => {
    await renderApp(
      {
        index: () => <WelcomeScreen environment={null} />,
        login: () => <LoginScreen apiUrl={apiUrl} />,
      },
      { initialUrl: '/', storage: memorySessionStorage() },
    );
    await fireEvent.press(screen.getByTestId('welcome-login-button'));
    expect(screen).toHavePathname('/login');

    await fireEvent.press(screen.getByTestId('login-back'));

    expect(screen).toHavePathname('/');
  });

  it('does not submit without both fields', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');
    await renderLogin();

    expect(screen.getByTestId('login-submit')).toBeDisabled();
    await fireEvent.changeText(screen.getByTestId('login-email'), 'operadora@tappy.example');
    expect(screen.getByTestId('login-submit')).toBeDisabled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe('home', () => {
  it('sends a visitor without session back to the welcome', async () => {
    await renderApp(
      { index: () => null, home: () => <HomeScreen /> },
      { initialUrl: '/home', storage: memorySessionStorage() },
    );

    await waitFor(() => expect(screen).toHavePathname('/'));
  });
});
