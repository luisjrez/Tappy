import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import type { ReactNode } from 'react';

import { SessionProvider } from '@/session/session-context';
import { createSessionManager } from '@/session/session-manager';
import { memorySessionStorage } from '@/test-utils/memory-session-storage';

import { HomeScreen } from '../home/home-screen';
import { LoginScreen } from './login-screen';

const apiUrl = 'https://api.example.test';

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

const createProviders = () => {
  const manager = createSessionManager({
    apiUrl,
    storage: memorySessionStorage(),
    now: () => new Date(),
  });
  const Providers = ({ children }: { children: ReactNode }) => (
    <SessionProvider manager={manager}>{children}</SessionProvider>
  );
  return Providers;
};

const renderLogin = () => {
  const Providers = createProviders();
  return renderRouter(
    {
      index: () => (
        <Providers>
          <LoginScreen apiUrl={apiUrl} />
        </Providers>
      ),
    },
    { initialUrl: '/' },
  );
};

const renderApp = () =>
  renderRouter(
    {
      login: () => <LoginScreen apiUrl={apiUrl} />,
      home: () => <HomeScreen />,
    },
    { initialUrl: '/login', wrapper: createProviders() },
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
    await renderApp();

    await fillAndSubmit('operadora@tappy.example', 'secreta-123');

    expect(await screen.findByTestId('home-identity')).toHaveTextContent(
      /operadora@tappy\.example/,
    );
    expect(screen).toHavePathname('/home');
  });

  it('keeps the form and explains why an admin cannot charge', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(answer(200, session))
      .mockResolvedValueOnce(answer(200, { ...operator, role: 'admin' }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    await renderApp();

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
    await renderApp();

    await fillAndSubmit('operadora@tappy.example', 'secreta-123');

    expect(await screen.findByTestId('login-error')).toHaveTextContent(
      'No pudimos conectar con Tappy. Revisa tu internet e intenta de nuevo.',
    );
    expect(screen.getByTestId('login-email')).toHaveProp('value', 'operadora@tappy.example');
    expect(screen.getByTestId('login-password')).toHaveProp('value', '');

    await fireEvent.changeText(screen.getByTestId('login-password'), 'secreta-123');
    await fireEvent.press(screen.getByTestId('login-submit'));

    expect(await screen.findByTestId('home-identity')).toBeOnTheScreen();
  });

  it('marks invalid fields next to their inputs', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValueOnce(
      answer(422, {
        detail: [{ type: 'string_too_short', loc: ['body', 'password'], msg: 'x' }],
      }),
    );
    await renderApp();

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
    await renderApp();

    await fillAndSubmit('operadora@tappy.example', 'secreta-123');

    expect(await screen.findByTestId('login-error')).toHaveTextContent(/req-ABC12345/);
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
    await renderRouter(
      { index: () => null, home: () => <HomeScreen /> },
      { initialUrl: '/home', wrapper: createProviders() },
    );

    expect(screen).toHavePathname('/');
  });
});
