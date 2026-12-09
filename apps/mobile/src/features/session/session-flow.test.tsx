import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import type { ReactNode } from 'react';

import type { AppEnvironment } from '@/config/environment';
import { LoginScreen } from '@/features/auth/login-screen';
import { HomeScreen } from '@/features/home/home-screen';
import { SessionProvider } from '@/session/session-context';
import { createSessionManager } from '@/session/session-manager';
import {
  memorySessionStorage,
  type MemorySessionStorage,
} from '@/test-utils/memory-session-storage';

import { EntryScreen } from './entry-screen';

const apiUrl = 'https://api.example.test';
const environment: AppEnvironment = {
  name: 'development',
  apiUrl,
  label: 'Desarrollo',
  storybook: false,
};

const identityA = {
  reference: 'ref-a',
  email: 'operadora.a@tappy.example',
  role: 'operator',
  status: 'active',
};
const identityB = { ...identityA, reference: 'ref-b', email: 'operador.b@tappy.example' };

const storedA = JSON.stringify({
  session: {
    accessToken: 'access-a',
    accessExpiresAt: '2099-01-01T00:00:00Z',
    refreshToken: 'refresh-a',
    refreshExpiresAt: '2099-02-01T00:00:00Z',
  },
  identity: identityA,
});

const sessionB = {
  access_token: 'access-b',
  token_type: 'bearer',
  expires_at: '2099-01-01T00:00:00Z',
  refresh_token: 'refresh-b',
  refresh_expires_at: '2099-02-01T00:00:00Z',
};

const answer = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const renderApp = (storage: MemorySessionStorage) => {
  const manager = createSessionManager({ apiUrl, storage, now: () => new Date() });
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <SessionProvider manager={manager}>{children}</SessionProvider>
  );
  return renderRouter(
    {
      index: () => <EntryScreen environment={environment} />,
      login: () => <LoginScreen apiUrl={apiUrl} />,
      home: () => <HomeScreen />,
    },
    { initialUrl: '/', wrapper: Wrapper },
  );
};

describe('session flow', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('verifies a stored session before showing anything about the operator', async () => {
    let confirm: (value: Response) => void = () => undefined;
    jest.spyOn(global, 'fetch').mockReturnValueOnce(
      new Promise<Response>((resolve) => {
        confirm = resolve;
      }),
    );
    await renderApp(memorySessionStorage(storedA));

    expect(screen.getByTestId('session-restoring')).toBeOnTheScreen();
    expect(screen.queryByText(/operadora\.a/)).toBeNull();

    confirm(answer(200, identityA));

    expect(await screen.findByTestId('home-identity')).toHaveTextContent(
      /operadora\.a@tappy\.example/,
    );
  });

  it('offers a retry when the session cannot be verified offline', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockRejectedValueOnce(new TypeError('Network request failed'))
      .mockResolvedValueOnce(answer(200, identityA));
    await renderApp(memorySessionStorage(storedA));

    expect(await screen.findByTestId('session-unverified')).toBeOnTheScreen();
    expect(screen.queryByText(/operadora\.a/)).toBeNull();

    await fireEvent.press(screen.getByTestId('session-retry'));

    expect(await screen.findByTestId('home-identity')).toBeOnTheScreen();
  });

  it('revokes the session online, forgets it and says so', async () => {
    const storage = memorySessionStorage(storedA);
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(answer(200, identityA))
      .mockResolvedValueOnce(answer(204));
    await renderApp(storage);

    await fireEvent.press(await screen.findByTestId('home-sign-out'));

    expect(await screen.findByTestId('session-notice')).toHaveTextContent('Cerraste sesión.');
    expect(screen).toHavePathname('/');
    expect(storage.value).toBeNull();
  });

  it('signs out locally offline and does not claim the server revoked it', async () => {
    const storage = memorySessionStorage(storedA);
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(answer(200, identityA))
      .mockRejectedValueOnce(new TypeError('Network request failed'));
    await renderApp(storage);

    await fireEvent.press(await screen.findByTestId('home-sign-out'));

    expect(await screen.findByTestId('session-notice')).toHaveTextContent(
      'Saliste en este teléfono, pero no pudimos avisar al servidor. Tu sesión se cerrará sola cuando venza.',
    );
    expect(storage.value).toBeNull();
  });

  it('never shows operator A to operator B after switching accounts', async () => {
    const storage = memorySessionStorage(storedA);
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(answer(200, identityA))
      .mockResolvedValueOnce(answer(204))
      .mockResolvedValueOnce(answer(200, sessionB))
      .mockResolvedValueOnce(answer(200, identityB));
    await renderApp(storage);

    await fireEvent.press(await screen.findByTestId('home-sign-out'));
    await fireEvent.press(await screen.findByTestId('welcome-login-button'));
    await fireEvent.changeText(screen.getByTestId('login-email'), 'operador.b@tappy.example');
    await fireEvent.changeText(screen.getByTestId('login-password'), 'secreta-123');
    await fireEvent.press(screen.getByTestId('login-submit'));

    expect(await screen.findByTestId('home-identity')).toHaveTextContent(
      /operador\.b@tappy\.example/,
    );
    expect(screen.queryByText(/operadora\.a/)).toBeNull();
    expect(storage.value).toContain('refresh-b');
    expect(storage.value).not.toContain('refresh-a');
  });
});
