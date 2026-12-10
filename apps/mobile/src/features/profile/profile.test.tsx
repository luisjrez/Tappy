import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import { HomeScreen } from '@/features/home/home-screen';
import { EntryScreen } from '@/features/session/entry-screen';
import { routeFetch } from '@/test-utils/fetch-routes';
import { renderApp, signedInStorage, testApiUrl } from '@/test-utils/render-app';

import { ProfileScreen } from './profile-screen';

const me = {
  status: 200,
  body: {
    reference: 'ref-a',
    email: 'operadora.a@tappy.example',
    role: 'operator',
    status: 'active',
  },
};

const receiver = {
  status: 200,
  body: {
    beneficiary_name: 'Panadería Aurora SA de CV',
    masked_account: '**************4821',
    enabled: true,
    can_issue: true,
    blocked_reason: null,
  },
};

const routes = {
  'GET /auth/me': me,
  'GET /merchants': { status: 200, body: [{ id: 'm-1', name: 'Panadería Aurora', members: [] }] },
  'GET /merchants/m-1/receiver': receiver,
};

const openApp = (initialUrl: string) =>
  renderApp(
    {
      index: () => (
        <EntryScreen
          environment={{
            name: 'development',
            apiUrl: testApiUrl,
            label: 'Desarrollo',
            storybook: false,
          }}
        />
      ),
      home: HomeScreen,
      profile: ProfileScreen,
    },
    { initialUrl, storage: signedInStorage() },
  );

describe('profile', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('shows who is signed in and the merchant receiver as read-only data', async () => {
    routeFetch(routes);
    await openApp('/profile');

    expect(await screen.findByTestId('profile-merchant')).toHaveTextContent('Panadería Aurora');
    expect(screen.getByTestId('profile-email')).toHaveTextContent('operadora.a@tappy.example');
    expect(screen.getByTestId('profile-role')).toHaveTextContent('Operador');
    await waitFor(() => {
      expect(screen.getByTestId('profile-receiver')).toHaveTextContent(
        /Panadería Aurora SA de CV.*···· 4821/,
      );
    });
    expect(screen.queryByText(/Editar|Cambiar cuenta|Crear cuenta/)).toBeNull();
    expect(screen.getByTestId('profile-terms-pending')).toHaveTextContent(
      /aún no están publicados/,
    );
  });

  it('changes the merchant from the profile and asks for it again on Home', async () => {
    routeFetch({
      ...routes,
      'GET /merchants': {
        status: 200,
        body: [
          { id: 'm-1', name: 'Panadería Aurora', members: [] },
          { id: 'm-2', name: 'Café Centro', members: [] },
        ],
      },
    });
    await openApp('/home');

    await fireEvent.press(await screen.findByTestId('merchant-option-m-1'));
    await fireEvent.press(await screen.findByTestId('home-profile'));
    await fireEvent.press(await screen.findByTestId('profile-change-merchant'));

    expect(await screen.findByTestId('merchant-choose')).toBeOnTheScreen();
  });

  it('does not offer to change the merchant when there is only one', async () => {
    routeFetch(routes);
    await openApp('/profile');

    expect(await screen.findByTestId('profile-merchant')).toHaveTextContent('Panadería Aurora');
    expect(screen.queryByTestId('profile-change-merchant')).toBeNull();
  });

  it('says the receiver could not be loaded instead of claiming it is missing', async () => {
    routeFetch({ ...routes, 'GET /merchants/m-1/receiver': 'offline' });
    await openApp('/profile');

    await waitFor(() => {
      expect(screen.getByTestId('profile-receiver')).toHaveTextContent(
        /No pudimos cargar la cuenta que recibe/,
      );
    });
    expect(screen.getByTestId('profile-receiver')).not.toHaveTextContent(/aún no prepara/);
  });

  it('lays out the profile like the Pen with a back band and a plain sign out row', async () => {
    routeFetch(routes);
    await openApp('/home');
    await fireEvent.press(await screen.findByTestId('home-profile'));

    expect(await screen.findByTestId('profile-band')).toHaveTextContent(/Panadería Aurora/);
    expect(screen.queryByText('Sesión')).toBeNull();
    expect(
      screen.queryByTestId('profile-sign-out-chevron', { includeHiddenElements: true }),
    ).toBeNull();
    const back = screen.getByTestId('profile-back');
    expect(back).toHaveProp('accessibilityLabel', 'Volver a Inicio');
    await fireEvent.press(back);

    expect(await screen.findByTestId('home-profile')).toBeOnTheScreen();
  });

  it('opens from the avatar on Home and signs out from the profile', async () => {
    routeFetch({ ...routes, 'POST /auth/logout': { status: 204 } });
    await openApp('/home');

    await fireEvent.press(await screen.findByTestId('home-profile'));
    await fireEvent.press(await screen.findByTestId('profile-sign-out'));

    expect(await screen.findByTestId('session-notice')).toHaveTextContent('Cerraste sesión.');
    expect(screen).toHavePathname('/');
  });
});
