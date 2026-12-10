import { Text } from 'react-native';
import { fireEvent, screen } from 'expo-router/testing-library';

import { fakeDate } from '@/test-utils/fake-date';
import { routeFetch } from '@/test-utils/fetch-routes';
import { renderApp, signedInStorage } from '@/test-utils/render-app';

import { ChargeDetailScreen } from './charge-detail-screen';

const me = {
  status: 200,
  body: {
    reference: 'ref-a',
    email: 'operadora.a@tappy.example',
    role: 'operator',
    status: 'active',
  },
};

const payload = 'SIMULATED-CODI-QR|sale-1|attempt-1';

const attempt = (status: string, nextAction: string, overrides: Record<string, unknown> = {}) => ({
  id: 'attempt-1',
  sale_id: 'sale-1',
  sale_reference: 'K7Q2M9X4TB',
  method: 'qr',
  status,
  simulated: true,
  provider_request_id: status === 'creating' ? null : 'SIM1234567',
  qr_payload: status === 'pending' ? payload : null,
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
  ...overrides,
});

const sale = (status: string, attempts: unknown[], covered = false) => ({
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
    confirmed_amount_cents: covered ? 30010 : 0,
    covered,
    transfers: [],
    exceptions: [],
  },
});

const openCharge = () =>
  renderApp(
    { index: () => null, 'charge/[saleId]': ChargeDetailScreen },
    { initialUrl: '/charge/sale-1', storage: signedInStorage() },
  );

const HomeStub = () => <Text testID="home-stub">Inicio</Text>;

const openChargeFromHome = () =>
  renderApp(
    { index: () => null, home: HomeStub, 'charge/[saleId]': ChargeDetailScreen },
    { initialUrl: '/charge/sale-1', storage: signedInStorage() },
  );

const slow = { timeout: 8000 };

describe('charge follow up', () => {
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('requests one QR attempt and shows the exact payload with amount, receiver and reference', async () => {
    fakeDate('2026-12-08T18:05:00Z');
    const fetchSpy = routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': [sale('open', []), sale('open', [attempt('pending', 'show_qr')])],
      'POST /sales/sale-1/attempts': { status: 201, body: attempt('pending', 'show_qr') },
    });
    await openCharge();

    await fireEvent.press(await screen.findByTestId('charge-show-qr'));

    expect(await screen.findByTestId('charge-qr')).toBeOnTheScreen();
    expect(screen.getByTestId('payment-qr-code', { includeHiddenElements: true })).toHaveProp(
      'value',
      payload,
    );
    expect(screen.getByTestId('charge-qr-amount')).toHaveTextContent('$300.10');
    expect(screen.getByTestId('charge-qr-reference')).toHaveTextContent('K7Q2M9X4TB');
    expect(screen.getByTestId('charge-qr-beneficiary')).toHaveTextContent(
      'Panadería Aurora SA de CV',
    );
    expect(screen.getByTestId('charge-simulated')).toHaveTextContent(/simulado/);
    expect(screen.getByTestId('charge-qr-expiry')).toHaveTextContent(/a las 12:15/);
    expect(screen.getByTestId('charge-qr-expiry')).toHaveTextContent(/^Vence en 10 min/);
    const attemptCalls = fetchSpy.mock.calls.filter(([url]) => String(url).endsWith('/attempts'));
    expect(attemptCalls).toHaveLength(1);
    expect(new Headers(attemptCalls[0][1]?.headers).get('Idempotency-Key')).toMatch(
      /^[A-Za-z0-9_-]{8,128}$/,
    );
  });

  it('lays out the waiting QR like the Pen with the concept, reference and delivery hold', async () => {
    fakeDate('2026-12-08T18:05:00Z');
    routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': sale('open', [attempt('pending', 'show_qr')]),
    });
    await openCharge();

    expect(await screen.findByTestId('charge-qr')).toBeOnTheScreen();
    expect(screen.getByTestId('charge-waiting-status')).toHaveTextContent('Esperando a tu cliente');
    expect(screen.getByTestId('charge-qr-concept')).toHaveTextContent(
      'Pedido de pan · Ref. K7Q2M9X4TB',
    );
    expect(screen.getByTestId('charge-qr-hint')).toHaveTextContent(
      'Escanea desde la app de tu banco',
    );
    expect(screen.getByTestId('charge-hold-order')).toHaveTextContent(
      'Entrega el pedido al ver «Pago recibido»',
    );
  });

  it('keeps the waiting band plain and pins the delivery hold above the button like the Pen', async () => {
    fakeDate('2026-12-08T18:05:00Z');
    routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': sale('open', [attempt('pending', 'show_qr')]),
    });
    await openCharge();

    expect(await screen.findByTestId('charge-qr')).toBeOnTheScreen();
    expect(screen.queryByTestId('charge-waiting-hero-deco')).not.toBeOnTheScreen();
    expect(screen.getByTestId('charge-waiting-nav')).toHaveStyle({ height: 52 });
    expect(screen.getByTestId('charge-waiting-footer')).toContainElement(
      screen.getByTestId('charge-hold-order'),
    );
    expect(screen.getByTestId('charge-waiting-footer')).toContainElement(
      screen.getByTestId('charge-done'),
    );
  });

  it('goes back to Home from the waiting QR header', async () => {
    fakeDate('2026-12-08T18:05:00Z');
    routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': sale('open', [attempt('pending', 'show_qr')]),
    });
    await openChargeFromHome();

    const back = await screen.findByTestId('charge-detail-back');
    expect(back).toHaveProp('accessibilityLabel', 'Volver a Inicio');
    await fireEvent.press(back);

    expect(await screen.findByTestId('home-stub')).toBeOnTheScreen();
  });

  it('follows the server until the reception is validated and only then says payment received', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': [
        sale('open', [attempt('creating', 'wait_for_qr')]),
        sale('open', [attempt('pending', 'show_qr')]),
        sale('open', [attempt('reconciling', 'wait_for_verification')]),
        sale('paid', [attempt('paid', 'none')], true),
      ],
    });
    await openCharge();

    expect(await screen.findByTestId('charge-preparing')).toBeOnTheScreen();
    expect(await screen.findByTestId('charge-qr', {}, slow)).toBeOnTheScreen();
    expect(await screen.findByTestId('charge-verifying', {}, slow)).toHaveTextContent(
      /Comprobando con el banco/,
    );
    expect(screen.queryByTestId('charge-received')).toBeNull();
    expect(await screen.findByTestId('charge-received', {}, slow)).toHaveTextContent(
      /Pago recibido/,
    );
  }, 20000);

  it('lists what the bank confirmed once the payment is received', async () => {
    const paid = sale('paid', [attempt('paid', 'none')], true);
    routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': {
        ...paid,
        body: {
          ...paid.body,
          transfers: [
            {
              provider_transaction_id: 'CD2026120810461',
              amount_cents: 30010,
              occurred_at: '2026-12-08T16:46:00Z',
              dated_by: 'payment',
              received_at: '2026-12-08T16:46:04Z',
              beneficiary_name: 'Panadería Aurora SA de CV',
              masked_account: '**************4821',
            },
          ],
        },
      },
    });
    await openCharge();

    expect(await screen.findByTestId('charge-received')).toHaveTextContent(/Pago recibido/);
    expect(screen.getByTestId('charge-received-amount')).toHaveTextContent('$300.10');
    expect(screen.getByTestId('charge-detail-date')).toHaveTextContent(/8 dic 2026/);
    expect(screen.getByTestId('charge-detail-time')).toHaveTextContent(/10:46/);
    expect(screen.getByTestId('charge-detail-method')).toHaveTextContent(/QR CoDi/);
    expect(screen.getByTestId('charge-detail-concept')).toHaveTextContent(/Pedido de pan/);
    expect(screen.getByTestId('charge-detail-reference')).toHaveTextContent(/K7Q2M9X4TB/);
    expect(screen.getByTestId('charge-detail-tracking')).toHaveTextContent(/CD2026120810461/);
    expect(screen.queryByTestId('charge-status')).toBeNull();
  });

  it('closes a received payment to Home and offers a new charge instead of going back', async () => {
    fakeDate('2026-12-08T18:05:00Z');
    routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': sale('paid', [attempt('paid', 'none', { simulated: false })], true),
    });
    await openChargeFromHome();

    expect(await screen.findByTestId('charge-received')).toHaveTextContent(
      /Confirmado por el banco vía CoDi$/,
    );
    expect(screen.getByTestId('charge-new')).toHaveTextContent('Nuevo cobro');
    expect(screen.queryByTestId('charge-done')).toBeNull();
    expect(screen.queryByTestId('charge-received-deco')).not.toBeOnTheScreen();
    const close = screen.getByTestId('charge-detail-close');
    expect(close).toHaveProp('accessibilityLabel', 'Cerrar');
    await fireEvent.press(close);

    expect(await screen.findByTestId('home-stub')).toBeOnTheScreen();
  });

  it('keeps a sale under review apart from a received payment', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': sale('review', [attempt('paid', 'none')], true),
    });
    await openCharge();

    expect(await screen.findByTestId('charge-review')).toHaveTextContent(/En revisión/);
    expect(screen.queryByTestId('charge-received')).toBeNull();
  });

  it('fails safe with an unknown next action and never offers to charge again', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': sale('open', [attempt('pending', 'celebrate')]),
    });
    await openCharge();

    expect(await screen.findByTestId('charge-unknown')).toHaveTextContent(/No repitas el cobro/);
    expect(screen.queryByTestId('charge-qr')).toBeNull();
    expect(screen.queryByTestId('charge-show-qr')).toBeNull();
  });

  it('tells the operator how long it will wait after a quota answer and keeps the QR', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': [
        sale('open', [attempt('pending', 'show_qr')]),
        { status: 429, body: { detail: 'slow down', retry_after_seconds: 30 } },
      ],
    });
    await openCharge();
    expect(await screen.findByTestId('charge-qr')).toBeOnTheScreen();

    expect(await screen.findByTestId('charge-quota', {}, slow)).toHaveTextContent(/30 segundos/);
    expect(screen.getByTestId('charge-qr')).toBeOnTheScreen();
  }, 15000);
});
