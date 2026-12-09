import { screen, waitFor } from 'expo-router/testing-library';
import { AccessibilityInfo } from 'react-native';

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

const slow = { timeout: 8000 };

describe('charge announcements', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('announces each change of the charge state to the screen reader', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': [
        sale('open', [attempt('pending', 'show_qr')]),
        sale('open', [attempt('reconciling', 'wait_for_verification')]),
        sale('paid', [attempt('paid', 'none')], true),
      ],
    });
    await openCharge();

    expect(await screen.findByTestId('charge-received', {}, slow)).toBeOnTheScreen();
    await waitFor(() => {
      expect(announce.mock.calls).toEqual([
        ['Comprobando con el banco. No cobres de nuevo ni entregues el pedido todavía.'],
        ['Pago recibido: 300 pesos con 10 centavos. Ya puedes entregar el pedido.'],
      ]);
    });
  }, 20000);
});
