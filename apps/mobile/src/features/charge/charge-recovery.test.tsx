import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import { HomeScreen } from '@/features/home/home-screen';
import { routeFetch } from '@/test-utils/fetch-routes';
import { renderApp, signedInStorage } from '@/test-utils/render-app';

import { ChargeDetailScreen } from './charge-detail-screen';

const recoveryKey = 'tappy.charge-recovery.test.ref-a';

const me = (reference = 'ref-a', email = 'operadora.a@tappy.example') => ({
  status: 200,
  body: { reference, email, role: 'operator', status: 'active' },
});
const merchants = { status: 200, body: [] };

const attempt = (status: string, nextAction: string) => ({
  id: 'attempt-1',
  sale_id: 'sale-1',
  sale_reference: 'K7Q2M9X4TB',
  method: 'qr',
  status,
  simulated: true,
  provider_request_id: 'SIM1234567',
  qr_payload: status === 'pending' ? 'SIMULATED-CODI-QR|sale-1' : null,
  provider_folio: null,
  payer_phone: null,
  payment_url: null,
  failure_code: null,
  created_at: '2026-12-08T18:00:00Z',
  expires_at: status === 'pending' ? '2026-12-08T18:15:00Z' : null,
  next_action: nextAction,
  verified_at: null,
  withdrawn_at: null,
  previous_attempt_id: null,
  late_payment_possible: false,
});

const sale = (status: string, attempts: unknown[]) => ({
  status: 200,
  body: {
    id: 'sale-1',
    merchant_id: 'm-1',
    reference: 'K7Q2M9X4TB',
    amount_cents: 30010,
    currency: 'MXN',
    concept: 'Pedido de pan',
    status,
    beneficiary_name: 'Panadería Aurora SA de CV',
    masked_account: '**************4821',
    created_at: '2026-12-08T18:00:00Z',
    attempts,
    confirmed_amount_cents: status === 'paid' ? 30010 : 0,
    covered: status === 'paid',
    transfers: [],
    exceptions: [],
  },
});

const rememberPendingAttempt = () =>
  AsyncStorage.setItem(
    recoveryKey,
    JSON.stringify({
      activeSaleId: 'sale-1',
      pendingAttempt: { saleId: 'sale-1', idempotencyKey: 'attempt-key-before-1' },
    }),
  );

const openHome = (storage = signedInStorage()) =>
  renderApp(
    { index: () => null, home: HomeScreen, 'charge/[saleId]': ChargeDetailScreen },
    { initialUrl: '/home', storage },
  );

const attemptPosts = (fetchSpy: jest.SpyInstance) =>
  fetchSpy.mock.calls.filter(([url]) => String(url).endsWith('/sales/sale-1/attempts'));

const slow = { timeout: 8000 };

describe('charge recovery', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('recovers the attempt the server already processed without asking again', async () => {
    await rememberPendingAttempt();
    const fetchSpy = routeFetch({
      'GET /auth/me': me(),
      'GET /merchants': merchants,
      'GET /sales/sale-1': sale('open', [attempt('pending', 'show_qr')]),
    });
    await openHome();

    await fireEvent.press(await screen.findByTestId('active-charge-resume'));

    expect(await screen.findByTestId('charge-qr')).toBeOnTheScreen();
    expect(attemptPosts(fetchSpy)).toHaveLength(0);
    expect(JSON.parse((await AsyncStorage.getItem(recoveryKey)) ?? '{}').pendingAttempt).toBeNull();
  });

  it('repeats a lost attempt request with the same key when the server never got it', async () => {
    await rememberPendingAttempt();
    const fetchSpy = routeFetch({
      'GET /auth/me': me(),
      'GET /merchants': merchants,
      'GET /sales/sale-1': [sale('open', []), sale('open', [attempt('pending', 'show_qr')])],
      'POST /sales/sale-1/attempts': { status: 200, body: attempt('pending', 'show_qr') },
    });
    await openHome();

    await fireEvent.press(await screen.findByTestId('active-charge-resume'));

    expect(await screen.findByTestId('charge-qr')).toBeOnTheScreen();
    expect(attemptPosts(fetchSpy)).toHaveLength(1);
    expect(new Headers(attemptPosts(fetchSpy)[0][1]?.headers).get('Idempotency-Key')).toBe(
      'attempt-key-before-1',
    );
  });

  it('explains like the Pen that a charge being verified cannot be checked while offline', async () => {
    const fetchSpy = routeFetch({
      'GET /auth/me': me(),
      'GET /sales/sale-1': [
        sale('open', [attempt('reconciling', 'wait_for_verification')]),
        'offline',
      ],
    });
    await renderApp(
      { index: () => null, 'charge/[saleId]': ChargeDetailScreen },
      { initialUrl: '/charge/sale-1', storage: signedInStorage() },
    );
    expect(await screen.findByTestId('charge-verifying')).toBeOnTheScreen();

    expect(await screen.findByTestId('charge-offline', {}, slow)).toHaveTextContent(
      /Aún no podemos comprobar este pago/,
    );
    expect(screen.getByTestId('charge-outcome-status')).toHaveTextContent(/^Sin conexión · /);
    expect(screen.getByTestId('charge-fact-state')).toHaveTextContent('EstadoSin comprobar');
    expect(screen.getByTestId('charge-reference')).toHaveTextContent('ReferenciaK7Q2M9X4TB');
    expect(screen.getByTestId('charge-outcome-tip')).toHaveTextContent(
      'Entrega el pedido solo cuando veas «Pago recibido».',
    );
    expect(screen.queryByTestId('charge-verifying')).toBeNull();
    const before = fetchSpy.mock.calls.length;
    await fireEvent.press(screen.getByTestId('charge-offline-retry'));

    await waitFor(() => expect(fetchSpy.mock.calls.length).toBeGreaterThan(before));
  }, 20000);

  it('marks the charge as unchecked while offline and keeps its reference until it can ask again', async () => {
    routeFetch({
      'GET /auth/me': me(),
      'GET /sales/sale-1': [
        sale('open', [attempt('pending', 'show_qr')]),
        'offline',
        sale('paid', [attempt('paid', 'none')]),
      ],
    });
    await renderApp(
      { index: () => null, 'charge/[saleId]': ChargeDetailScreen },
      { initialUrl: '/charge/sale-1', storage: signedInStorage() },
    );
    expect(await screen.findByTestId('charge-qr')).toBeOnTheScreen();

    expect(await screen.findByTestId('charge-unchecked', {}, slow)).toHaveTextContent(
      /Sin comprobar/,
    );
    expect(screen.getByTestId('charge-unchecked')).toHaveTextContent(/Última actualización/);
    expect(screen.getByTestId('charge-qr-reference')).toHaveTextContent('K7Q2M9X4TB');
    expect(screen.queryByTestId('charge-received')).toBeNull();

    expect(await screen.findByTestId('charge-received', {}, slow)).toBeOnTheScreen();
    expect(screen.queryByTestId('charge-unchecked')).toBeNull();
  }, 20000);

  it('lets the same operator recover the current result after signing in again', async () => {
    await AsyncStorage.setItem(
      recoveryKey,
      JSON.stringify({ activeSaleId: 'sale-1', pendingAttempt: null }),
    );
    routeFetch({
      'GET /auth/me': me(),
      'GET /merchants': merchants,
      'GET /sales/sale-1': sale('paid', [attempt('paid', 'none')]),
    });
    await openHome();

    await fireEvent.press(await screen.findByTestId('active-charge-resume'));

    expect(await screen.findByTestId('charge-received')).toBeOnTheScreen();
    expect(await AsyncStorage.getItem(recoveryKey)).toBeNull();
  });

  it('never offers the charge of another operator', async () => {
    await AsyncStorage.setItem(
      recoveryKey,
      JSON.stringify({ activeSaleId: 'sale-1', pendingAttempt: null }),
    );
    routeFetch({
      'GET /auth/me': me('ref-b', 'operador.b@tappy.example'),
      'GET /merchants': merchants,
    });
    const storage = signedInStorage('operador.b@tappy.example');
    storage.value = (storage.value ?? '').replace('"ref-a"', '"ref-b"');
    await openHome(storage);

    expect(await screen.findByTestId('home-screen')).toBeOnTheScreen();
    expect(screen.queryByTestId('active-charge-banner')).toBeNull();
  });
});
