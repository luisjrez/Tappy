import { fireEvent, screen } from 'expo-router/testing-library';

import type { AppEnvironment } from '@/config/environment';
import { LoginScreen } from '@/features/auth/login-screen';
import { HomeScreen } from '@/features/home/home-screen';
import { ProfileScreen } from '@/features/profile/profile-screen';
import { HelpTopicRoute } from '@/features/support/help-topic-screen';
import { HelpScreen } from '@/features/welcome/help-screen';
import {
  memorySessionStorage,
  type MemorySessionStorage,
} from '@/test-utils/memory-session-storage';
import { routeFetch } from '@/test-utils/fetch-routes';
import { renderApp, testApiUrl } from '@/test-utils/render-app';

import { EntryScreen } from './entry-screen';

const apiUrl = testApiUrl;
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

const openApp = (storage: MemorySessionStorage) =>
  renderApp(
    {
      index: () => <EntryScreen environment={environment} />,
      login: () => <LoginScreen apiUrl={apiUrl} />,
      home: () => <HomeScreen />,
      profile: () => <ProfileScreen />,
      'help/index': () => <HelpScreen />,
      'help/[topic]': HelpTopicRoute,
    },
    { initialUrl: '/', storage },
  );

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
    await openApp(memorySessionStorage(storedA));

    expect(screen.getByTestId('session-restoring')).toBeOnTheScreen();
    expect(screen.queryByText(/operadora\.a/)).toBeNull();

    confirm(answer(200, identityA));

    expect(await screen.findByTestId('home-profile')).toHaveProp(
      'accessibilityLabel',
      expect.stringMatching(/operadora\.a@tappy\.example/),
    );
  });

  it('offers a retry when the session cannot be verified offline', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockRejectedValueOnce(new TypeError('Network request failed'))
      .mockResolvedValueOnce(answer(200, identityA));
    await openApp(memorySessionStorage(storedA));

    expect(await screen.findByTestId('session-unverified')).toBeOnTheScreen();
    expect(screen.queryByText(/operadora\.a/)).toBeNull();

    await fireEvent.press(screen.getByTestId('session-retry'));

    expect(await screen.findByTestId('home-profile')).toBeOnTheScreen();
  });

  it('keeps local help reachable while the session cannot be verified offline', async () => {
    jest.spyOn(global, 'fetch').mockRejectedValue(new TypeError('Network request failed'));
    await openApp(memorySessionStorage(storedA));

    await fireEvent.press(await screen.findByTestId('session-help'));
    await fireEvent.press(await screen.findByTestId('support-topic-offline'));

    expect(await screen.findByTestId('help-topic')).toHaveTextContent(/Tienes un cobro en curso/);
    expect(screen).toHavePathname('/help/offline');
  });

  it('revokes the session online, forgets it and says so', async () => {
    const storage = memorySessionStorage(storedA);
    routeFetch({
      'GET /auth/me': { status: 200, body: identityA },
      'GET /merchants': { status: 200, body: [] },
      'POST /auth/logout': { status: 204 },
    });
    await openApp(storage);

    await fireEvent.press(await screen.findByTestId('home-profile'));
    await fireEvent.press(await screen.findByTestId('profile-sign-out'));

    expect(await screen.findByTestId('session-notice')).toHaveTextContent('Cerraste sesión.');
    expect(screen).toHavePathname('/');
    expect(storage.value).toBeNull();
  });

  it('signs out locally offline and does not claim the server revoked it', async () => {
    const storage = memorySessionStorage(storedA);
    routeFetch({
      'GET /auth/me': { status: 200, body: identityA },
      'GET /merchants': { status: 200, body: [] },
      'POST /auth/logout': 'offline',
    });
    await openApp(storage);

    await fireEvent.press(await screen.findByTestId('home-profile'));
    await fireEvent.press(await screen.findByTestId('profile-sign-out'));

    expect(await screen.findByTestId('session-notice')).toHaveTextContent(
      'Saliste en este teléfono, pero no pudimos avisar al servidor. Tu sesión se cerrará sola cuando venza.',
    );
    expect(storage.value).toBeNull();
  });

  it('never shows operator A to operator B after switching accounts', async () => {
    const storage = memorySessionStorage(storedA);
    routeFetch({
      'GET /auth/me': [
        { status: 200, body: identityA },
        { status: 200, body: identityB },
      ],
      'GET /merchants': { status: 200, body: [] },
      'POST /auth/logout': { status: 204 },
      'POST /auth/login': { status: 200, body: sessionB },
    });
    await openApp(storage);

    await fireEvent.press(await screen.findByTestId('home-profile'));
    await fireEvent.press(await screen.findByTestId('profile-sign-out'));
    await fireEvent.press(await screen.findByTestId('welcome-login-button'));
    await fireEvent.changeText(screen.getByTestId('login-email'), 'operador.b@tappy.example');
    await fireEvent.changeText(screen.getByTestId('login-password'), 'secreta-123');
    await fireEvent.press(screen.getByTestId('login-submit'));

    expect(await screen.findByTestId('home-profile')).toHaveProp(
      'accessibilityLabel',
      expect.stringMatching(/operador\.b@tappy\.example/),
    );
    expect(screen.queryByText(/operadora\.a/)).toBeNull();
    expect(storage.value).toContain('refresh-b');
    expect(storage.value).not.toContain('refresh-a');
  });
});
