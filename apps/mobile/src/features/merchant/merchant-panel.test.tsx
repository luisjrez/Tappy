import { act, fireEvent, screen } from 'expo-router/testing-library';

import { Text } from 'react-native';

import { HomeScreen } from '@/features/home/home-screen';
import { routeFetch } from '@/test-utils/fetch-routes';
import { renderApp, signedInStorage } from '@/test-utils/render-app';

const me = {
  status: 200,
  body: {
    reference: 'ref-a',
    email: 'operadora.a@tappy.example',
    role: 'operator',
    status: 'active',
  },
};
const panaderia = { id: 'm-1', name: 'Panadería Aurora', members: [] };
const cafe = { id: 'm-2', name: 'Café Centro', members: [] };
const readyReceiver = (beneficiary: string, last4: string) => ({
  status: 200,
  body: {
    beneficiary_name: beneficiary,
    masked_account: `**************${last4}`,
    enabled: true,
    can_issue: true,
    blocked_reason: null,
  },
});

const openHome = (storage = signedInStorage()) =>
  renderApp(
    { index: () => <Text testID="welcome-route">welcome</Text>, home: HomeScreen },
    { initialUrl: '/home', storage },
  );

describe('merchant panel', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('identifies the only merchant and shows its receiver', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /merchants': { status: 200, body: [panaderia] },
      'GET /merchants/m-1/receiver': readyReceiver('Panadería Aurora SA de CV', '4821'),
    });
    await openHome();

    expect(await screen.findByTestId('merchant-name')).toHaveTextContent('Panadería Aurora');
    expect(await screen.findByTestId('receiver-beneficiary')).toHaveTextContent(
      'Panadería Aurora SA de CV',
    );
    expect(screen.getByTestId('receiver-account')).toHaveTextContent('···· 4821');
    expect(screen.getByTestId('receiver-account')).toHaveProp(
      'accessibilityLabel',
      'Cuenta terminada en 4821',
    );
    expect(screen.getByTestId('receiver-status')).toHaveTextContent(/Listo para cobrar/);
    expect(screen.queryByTestId('merchant-change')).toBeNull();
  });

  it('helps an operator without merchants and does not offer charging', async () => {
    routeFetch({ 'GET /auth/me': me, 'GET /merchants': { status: 200, body: [] } });
    await openHome();

    expect(await screen.findByTestId('merchant-none')).toHaveTextContent(
      /Aún no tienes un comercio asignado/,
    );
    expect(screen.queryByTestId('receiver-status')).toBeNull();
  });

  it('asks to choose between several merchants and never mixes their data', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /merchants': { status: 200, body: [panaderia, cafe] },
      'GET /merchants/m-1/receiver': readyReceiver('Panadería Aurora SA de CV', '4821'),
      'GET /merchants/m-2/receiver': readyReceiver('Café Centro SC', '7310'),
    });
    await openHome();

    expect(await screen.findByTestId('merchant-choose')).toBeOnTheScreen();
    expect(screen.queryByTestId('receiver-status')).toBeNull();

    await fireEvent.press(screen.getByTestId('merchant-option-m-2'));
    expect(await screen.findByTestId('receiver-beneficiary')).toHaveTextContent('Café Centro SC');

    await fireEvent.press(screen.getByTestId('merchant-change'));
    await fireEvent.press(await screen.findByTestId('merchant-option-m-1'));

    expect(await screen.findByTestId('receiver-beneficiary')).toHaveTextContent(
      'Panadería Aurora SA de CV',
    );
    expect(screen.queryByText('Café Centro SC')).toBeNull();
    expect(screen.getByTestId('receiver-account')).toHaveTextContent('···· 4821');
  });

  it('explains a paused receiver and blocks charging', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /merchants': { status: 200, body: [panaderia] },
      'GET /merchants/m-1/receiver': {
        status: 200,
        body: {
          beneficiary_name: 'Panadería Aurora SA de CV',
          masked_account: '**************4821',
          enabled: false,
          can_issue: false,
          blocked_reason: 'The receiving account is disabled; new charges are blocked',
        },
      },
    });
    await openHome();

    expect(await screen.findByTestId('receiver-status')).toHaveTextContent(/Cobros en pausa/);
    expect(screen.getByTestId('receiver-status')).toHaveTextContent(
      /Pide a tu administrador que la active/,
    );
    expect(screen.queryByText(/disabled/)).toBeNull();
  });

  it('removes the merchant content when access is withdrawn', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /merchants': [
        { status: 200, body: [panaderia] },
        { status: 200, body: [] },
      ],
      'GET /merchants/m-1/receiver': { status: 404, body: { detail: 'Not found' } },
      'GET /merchants/m-1': { status: 404, body: { detail: 'Not found' } },
    });
    await openHome();

    expect(await screen.findByTestId('merchant-none')).toBeOnTheScreen();
    expect(screen.queryByText('Panadería Aurora')).toBeNull();
    expect(screen.queryByTestId('receiver-status')).toBeNull();
  });

  it('offers a retry when merchants cannot be loaded', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /merchants': ['offline', { status: 200, body: [panaderia] }],
      'GET /merchants/m-1/receiver': readyReceiver('Panadería Aurora SA de CV', '4821'),
    });
    await openHome();

    await fireEvent.press(await screen.findByTestId('merchant-retry'));

    expect(await screen.findByTestId('merchant-name')).toHaveTextContent('Panadería Aurora');
  });

  it('reloads the receiver when the operator pulls to refresh', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /merchants': { status: 200, body: [panaderia] },
      'GET /merchants/m-1/receiver': [
        {
          status: 200,
          body: {
            beneficiary_name: 'Panadería Aurora SA de CV',
            masked_account: '**************4821',
            enabled: false,
            can_issue: false,
            blocked_reason: null,
          },
        },
        readyReceiver('Panadería Aurora SA de CV', '4821'),
      ],
    });
    await openHome();
    expect(await screen.findByTestId('receiver-status')).toHaveTextContent(/Cobros en pausa/);

    await act(async () => {
      screen.getByTestId('home-screen').props.refreshControl.props.onRefresh();
    });

    expect(await screen.findByText('Listo para cobrar')).toBeOnTheScreen();
  });

  it('ends the session when the server rejects the token of a revoked operator', async () => {
    const storage = signedInStorage();
    routeFetch({
      'GET /auth/me': me,
      'GET /merchants': { status: 401, body: { detail: 'Invalid token' } },
    });
    await openHome(storage);

    expect(await screen.findByTestId('welcome-route')).toBeOnTheScreen();
    expect(screen.queryByText(/operadora\.a/)).toBeNull();
    expect(storage.value).toBeNull();
  });
});
