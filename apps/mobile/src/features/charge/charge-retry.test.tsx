import { Text } from 'react-native';
import { act, fireEvent, screen } from 'expo-router/testing-library';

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

const attempt = (
  id: string,
  status: string,
  nextAction: string,
  extra: Record<string, unknown> = {},
) => ({
  id,
  sale_id: 'sale-1',
  sale_reference: 'K7Q2M9X4TB',
  method: 'qr',
  status,
  simulated: true,
  provider_request_id: `SIM-${id}`,
  qr_payload: status === 'pending' ? `SIMULATED-CODI-QR|${id}` : null,
  provider_folio: null,
  payer_phone: null,
  payment_url: null,
  failure_code: null,
  created_at: '2026-12-08T18:00:00Z',
  expires_at: '2026-12-08T18:15:00Z',
  next_action: nextAction,
  verified_at: null,
  withdrawn_at: null,
  previous_attempt_id: null,
  late_payment_possible: false,
  ...extra,
});

const sale = (status: string, attempts: unknown[], confirmed = 0) => ({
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
    confirmed_amount_cents: confirmed,
    covered: confirmed >= 30010,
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

const attemptPosts = (fetchSpy: jest.SpyInstance) =>
  fetchSpy.mock.calls.filter(([url]) => String(url).endsWith('/sales/sale-1/attempts'));

describe('charge retry', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('keeps following the server when the local clock passes the expiry', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': sale('open', [
        attempt('attempt-1', 'pending', 'show_qr', { expires_at: '2000-01-01T00:00:00Z' }),
      ]),
    });
    await openCharge();

    expect(await screen.findByTestId('charge-qr')).toBeOnTheScreen();
    expect(screen.queryByTestId('charge-new-qr')).toBeNull();
  });

  it('explains that an expired QR is being verified and does not allow another yet', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': sale('open', [attempt('attempt-1', 'expired', 'verify_before_retry')]),
    });
    await openCharge();

    expect(await screen.findByTestId('charge-verifying')).toHaveTextContent(/venció/);
    expect(screen.queryByTestId('charge-new-qr')).toBeNull();
  });

  it('creates a single new attempt on the same sale when the server allows it', async () => {
    const fetchSpy = routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': [
        sale('open', [
          attempt('attempt-1', 'expired', 'new_attempt', { verified_at: '2026-12-08T18:20:00Z' }),
        ]),
        sale('open', [
          attempt('attempt-1', 'expired', 'none'),
          attempt('attempt-2', 'pending', 'show_qr', { late_payment_possible: true }),
        ]),
      ],
      'POST /sales/sale-1/attempts': {
        status: 201,
        body: attempt('attempt-2', 'pending', 'show_qr', { late_payment_possible: true }),
      },
    });
    await openCharge();

    const retry = await screen.findByTestId('charge-new-qr');
    await fireEvent.press(retry);
    await fireEvent.press(retry);

    expect(await screen.findByTestId('charge-qr')).toBeOnTheScreen();
    expect(attemptPosts(fetchSpy)).toHaveLength(1);
    expect(screen.getByTestId('charge-late-payment')).toHaveTextContent(/QR anterior/);
    expect(screen.getByTestId('charge-qr-reference')).toHaveTextContent('K7Q2M9X4TB');
  });

  it('explains an expired QR like the Pen with when it expired, the charge facts and a close', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': sale('open', [
        attempt('attempt-1', 'expired', 'new_attempt', { verified_at: '2026-12-08T18:20:00Z' }),
      ]),
    });
    await renderApp(
      { index: () => null, home: HomeStub, 'charge/[saleId]': ChargeDetailScreen },
      { initialUrl: '/charge/sale-1', storage: signedInStorage() },
    );

    expect(await screen.findByTestId('charge-outcome-status')).toHaveTextContent(
      /^Venció a las 12:15/,
    );
    expect(screen.getByTestId('charge-not-current')).toHaveTextContent(
      /Este QR ya no se puede pagar/,
    );
    expect(screen.getByTestId('charge-fact-amount')).toHaveTextContent('Monto$300.10');
    expect(screen.getByTestId('charge-fact-concept')).toHaveTextContent('ConceptoPedido de pan');
    expect(screen.getByTestId('charge-fact-method')).toHaveTextContent('MétodoQR CoDi');
    expect(screen.getByTestId('charge-reference')).toHaveTextContent('ReferenciaK7Q2M9X4TB');
    expect(screen.queryByTestId('charge-done')).toBeNull();
    await fireEvent.press(screen.getByTestId('charge-detail-close'));

    expect(await screen.findByTestId('home-stub')).toBeOnTheScreen();
  });

  it('keeps the charge and shows its current state when another attempt is already active', async () => {
    const fetchSpy = routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': [
        sale('open', [attempt('attempt-1', 'expired', 'new_attempt')]),
        sale('open', [
          attempt('attempt-1', 'expired', 'none'),
          attempt('attempt-2', 'pending', 'show_qr'),
        ]),
      ],
      'POST /sales/sale-1/attempts': { status: 409, body: { detail: 'active attempt' } },
    });
    await openCharge();

    await fireEvent.press(await screen.findByTestId('charge-new-qr'));

    expect(await screen.findByTestId('charge-qr')).toBeOnTheScreen();
    expect(attemptPosts(fetchSpy)).toHaveLength(1);
  });

  it('never hides money received in review and offers no way to refund or mark it received', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': sale(
        'review',
        [attempt('attempt-1', 'paid', 'none'), attempt('attempt-2', 'paid', 'none')],
        60020,
      ),
    });
    await openCharge();

    expect(await screen.findByTestId('charge-review')).toHaveTextContent(/En revisión/);
    expect(screen.getByTestId('charge-review-received')).toHaveTextContent(/\$600\.20/);
    expect(screen.queryByText(/Devolver|Marcar como recibido/)).toBeNull();
  });

  it('reminds that leaving the screen does not cancel the charge', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': sale('open', [attempt('attempt-1', 'pending', 'show_qr')]),
    });
    await openCharge();

    expect(await screen.findByTestId('charge-leave-note')).toHaveTextContent(
      /Salir de esta pantalla no cancela el cobro/,
    );
  });

  it('shows a later review when the operator refreshes a received charge', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': [
        sale('paid', [attempt('attempt-2', 'paid', 'none')], 30010),
        sale(
          'review',
          [attempt('attempt-1', 'expired', 'none'), attempt('attempt-2', 'paid', 'none')],
          60020,
        ),
      ],
    });
    await openCharge();
    expect(await screen.findByTestId('charge-received')).toBeOnTheScreen();

    await act(async () => {
      screen.getByTestId('charge-detail-screen').props.refreshControl.props.onRefresh();
    });

    expect(await screen.findByTestId('charge-review')).toBeOnTheScreen();
    expect(screen.getByTestId('charge-review-received')).toHaveTextContent(/\$600\.20/);
  });
});
