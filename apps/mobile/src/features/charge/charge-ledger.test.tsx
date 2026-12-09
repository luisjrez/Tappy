import { act, screen } from 'expo-router/testing-library';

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

const paidAttempt = {
  id: 'attempt-1',
  sale_id: 'sale-1',
  sale_reference: 'K7Q2M9X4TB',
  method: 'qr',
  status: 'paid',
  simulated: false,
  provider_request_id: 'QR-1',
  qr_payload: null,
  provider_folio: null,
  payer_phone: null,
  payment_url: null,
  failure_code: null,
  created_at: '2026-12-08T18:00:00Z',
  expires_at: '2026-12-08T18:15:00Z',
  next_action: 'none',
  verified_at: null,
  withdrawn_at: null,
  previous_attempt_id: null,
  late_payment_possible: false,
};

const transfer = (amount: number, occurredAt: string) => ({
  provider_transaction_id: `TX-${amount}-${occurredAt}`,
  amount_cents: amount,
  occurred_at: occurredAt,
  dated_by: 'bank',
  received_at: occurredAt,
  beneficiary_name: 'Panadería Aurora SA de CV',
  masked_account: '**************4821',
});

const sale = (overrides: Record<string, unknown>) => ({
  status: 200,
  body: {
    id: 'sale-1',
    merchant_id: 'm-1',
    reference: 'K7Q2M9X4TB',
    amount_cents: 30010,
    currency: 'MXN',
    concept: 'Pedido de pan',
    status: 'paid',
    beneficiary_name: 'Panadería Aurora SA de CV',
    masked_account: '**************4821',
    created_at: '2026-12-08T18:00:00Z',
    attempts: [paidAttempt],
    confirmed_amount_cents: 30010,
    covered: true,
    transfers: [transfer(30010, '2026-12-08T18:05:00Z')],
    exceptions: [],
    ...overrides,
  },
});

const openCharge = () =>
  renderApp(
    { index: () => null, 'charge/[saleId]': ChargeDetailScreen },
    { initialUrl: '/charge/sale-1', storage: signedInStorage() },
  );

describe('charge ledger', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('matches the API amounts and tells coverage apart from the number of transfers', async () => {
    routeFetch({ 'GET /auth/me': me, 'GET /sales/sale-1': sale({}) });
    await openCharge();

    expect(await screen.findByTestId('ledger-expected')).toHaveTextContent(/\$300\.10/);
    expect(screen.getByTestId('ledger-received')).toHaveTextContent(/\$300\.10/);
    expect(screen.getByTestId('ledger-transfers')).toHaveTextContent(/1 transferencia/);
    expect(screen.getByTestId('ledger-coverage')).toHaveTextContent(/Cubierto/);
    expect(screen.getByTestId('ledger-transfer-0')).toHaveTextContent(/\$300\.10/);
    expect(screen.queryByTestId('ledger-incident-0')).toBeNull();
  });

  it('shows a different amount as an incident and never as an exact payment', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': sale({
        status: 'review',
        confirmed_amount_cents: 29000,
        covered: false,
        transfers: [transfer(29000, '2026-12-08T18:05:00Z')],
        exceptions: [
          {
            id: 'exc-1',
            reason: 'amount_mismatch',
            expected_amount_cents: 30010,
            received_amount_cents: 29000,
            created_at: '2026-12-08T18:05:00Z',
            resolved_at: null,
          },
        ],
      }),
    });
    await openCharge();

    expect(await screen.findByTestId('ledger-incident-0')).toHaveTextContent(
      /El monto recibido no coincide con el cobro/,
    );
    expect(screen.getByTestId('ledger-incident-0')).toHaveTextContent(/\$300\.10/);
    expect(screen.getByTestId('ledger-incident-0')).toHaveTextContent(/\$290\.00/);
    expect(screen.getByTestId('ledger-coverage')).toHaveTextContent(/Sin cubrir/);
    expect(screen.getByTestId('ledger-help')).toHaveTextContent(/K7Q2M9X4TB/);
    expect(screen.queryByTestId('charge-received')).toBeNull();
    expect(screen.queryByText(/Marcar como recibido/)).toBeNull();
  });

  it('counts both transfers of a double reception', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': sale({
        status: 'review',
        confirmed_amount_cents: 60020,
        transfers: [
          transfer(30010, '2026-12-08T18:05:00Z'),
          transfer(30010, '2026-12-08T18:09:00Z'),
        ],
        exceptions: [
          {
            id: 'exc-2',
            reason: 'double_reception',
            expected_amount_cents: 30010,
            received_amount_cents: 30010,
            created_at: '2026-12-08T18:09:00Z',
            resolved_at: null,
          },
        ],
      }),
    });
    await openCharge();

    expect(await screen.findByTestId('ledger-transfers')).toHaveTextContent(/2 transferencias/);
    expect(screen.getByTestId('ledger-received')).toHaveTextContent(/\$600\.20/);
    expect(screen.getByTestId('ledger-coverage')).toHaveTextContent(/Cubierto/);
    expect(screen.getByTestId('ledger-incident-0')).toHaveTextContent(/Se recibieron dos pagos/);
  });

  it('reveals nothing about a sale that does not exist or belongs to another merchant', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': { status: 404, body: { detail: 'Sale not found' } },
    });
    await openCharge();

    expect(await screen.findByTestId('charge-not-found')).toHaveTextContent(
      /No encontramos este cobro/,
    );
    expect(screen.queryByTestId('charge-reference')).toBeNull();
  });

  it('removes cached details when the server stops authorizing them', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': [sale({}), { status: 404, body: { detail: 'Sale not found' } }],
    });
    await openCharge();
    expect(await screen.findByTestId('ledger-expected')).toBeOnTheScreen();

    await act(async () => {
      screen.getByTestId('charge-detail-screen').props.refreshControl.props.onRefresh();
    });

    expect(await screen.findByTestId('charge-not-found')).toBeOnTheScreen();
    expect(screen.queryByTestId('ledger-expected')).toBeNull();
    expect(screen.queryByText('K7Q2M9X4TB')).toBeNull();
  });
});
