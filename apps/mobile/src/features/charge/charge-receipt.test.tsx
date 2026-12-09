import { fireEvent, screen, waitFor } from 'expo-router/testing-library';
import { Share } from 'react-native';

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

const attempt = (status: string, nextAction: string) => ({
  id: 'attempt-1',
  sale_id: 'sale-1',
  sale_reference: 'K7Q2M9X4TB',
  method: 'qr',
  status,
  simulated: true,
  provider_request_id: 'SIM1234567',
  qr_payload: status === 'pending' ? 'SIMULATED-CODI-QR|sale-1|attempt-1' : null,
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

const sale = (status: string, attempts: unknown[], overrides: Record<string, unknown> = {}) => ({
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
    confirmed_amount_cents: status === 'open' ? 0 : 30010,
    covered: status !== 'open',
    transfers: [],
    exceptions: [],
    ...overrides,
  },
});

const shortPayment = {
  confirmed_amount_cents: 29000,
  covered: false,
  transfers: [
    {
      provider_transaction_id: 'TX-SHORT-1',
      amount_cents: 29000,
      occurred_at: '2026-12-08T18:05:00Z',
      dated_by: 'bank',
      received_at: '2026-12-08T18:05:02Z',
      beneficiary_name: 'Panadería Aurora SA de CV',
      masked_account: '**************4821',
    },
  ],
  exceptions: [
    {
      id: 'exc-1',
      reason: 'amount_mismatch',
      expected_amount_cents: 30010,
      received_amount_cents: 29000,
      created_at: '2026-12-08T18:05:02Z',
      resolved_at: null,
    },
  ],
};

const receipt = (underReview: boolean) => ({
  status: 200,
  body: {
    sale_id: 'sale-1',
    sale_reference: 'K7Q2M9X4TB',
    merchant_name: 'Panadería Aurora Demo',
    beneficiary_name: 'Panadería Aurora SA de CV',
    masked_account: '**************4821',
    amount_cents: 30010,
    currency: 'MXN',
    concept: 'Pedido de pan',
    provider_transaction_id: 'TX-SECRET-ID-1',
    paid_at: '2026-12-08T18:05:00Z',
    dated_by: 'bank',
    received_at: '2026-12-08T18:05:02Z',
    simulated: true,
    under_review: underReview,
  },
});

const openCharge = () =>
  renderApp(
    { index: () => null, 'charge/[saleId]': ChargeDetailScreen },
    { initialUrl: '/charge/sale-1', storage: signedInStorage() },
  );

const settledShareButton = () =>
  waitFor(() =>
    expect(screen.getByTestId('charge-share-receipt')).toHaveTextContent('Compartir comprobante'),
  );

const nonReadRequests = (spy: jest.SpyInstance<Promise<Response>, Parameters<typeof fetch>>) =>
  spy.mock.calls.filter(([, init]) => (init?.method ?? 'GET') !== 'GET');

const sharedMessage = (spy: jest.SpyInstance): string => {
  const content: unknown = spy.mock.calls[0]?.[0];
  return typeof content === 'object' && content !== null && 'message' in content
    ? String(content.message)
    : '';
};

describe('charge receipt', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('shares the server receipt of a received charge with minimal data', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': sale('paid', [attempt('paid', 'none')]),
      'GET /sales/sale-1/receipt': receipt(false),
    });
    const share = jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: Share.sharedAction, activityType: undefined });
    await openCharge();

    await fireEvent.press(await screen.findByTestId('charge-share-receipt'));

    await settledShareButton();
    expect(share).toHaveBeenCalledTimes(1);
    const message = sharedMessage(share);
    expect(message).toContain('Referencia: K7Q2M9X4TB');
    expect(message).toContain('Monto recibido: $300.10');
    expect(message).toContain('Fecha del banco: 8 de diciembre de 2026, 12:05 p.m.');
    expect(message).toContain('···· 4821');
    expect(message).toContain('Simulado');
    expect(message).not.toContain('TX-SECRET-ID-1');
    expect(message).not.toContain('**');
    expect(screen.queryByTestId('charge-receipt-sent')).toBeNull();
  });

  it('keeps the review warning in a shared receipt of a sale under review', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': sale('review', [attempt('paid', 'none')]),
      'GET /sales/sale-1/receipt': receipt(true),
    });
    const share = jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: Share.sharedAction, activityType: undefined });
    await openCharge();

    await fireEvent.press(await screen.findByTestId('charge-share-receipt'));

    await settledShareButton();
    expect(share).toHaveBeenCalledTimes(1);
    expect(sharedMessage(share)).toContain('En revisión');
    expect(screen.getByTestId('charge-review')).toBeOnTheScreen();
  });

  it('offers no receipt for a charge still waiting for payment', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': sale('open', [attempt('pending', 'show_qr')]),
    });
    await openCharge();

    expect(await screen.findByTestId('charge-qr')).toBeOnTheScreen();
    expect(screen.queryByTestId('charge-share-receipt')).toBeNull();
  });

  it('explains the server condition and keeps the incident visible when a discrepancy has no receipt', async () => {
    const fetchSpy = routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': sale('review', [attempt('paid', 'none')], shortPayment),
      'GET /sales/sale-1/receipt': { status: 404, body: { detail: 'not found' } },
    });
    const share = jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: Share.sharedAction, activityType: undefined });
    await openCharge();

    await fireEvent.press(await screen.findByTestId('charge-share-receipt'));

    expect(await screen.findByTestId('charge-receipt-unavailable')).toHaveTextContent(
      /no tiene una recepción confirmada/,
    );
    await settledShareButton();
    expect(share).not.toHaveBeenCalled();
    expect(screen.getByTestId('charge-review')).toBeOnTheScreen();
    expect(screen.getByTestId('ledger-incident-0')).toHaveTextContent(
      /El monto recibido no coincide con el cobro/,
    );
    expect(nonReadRequests(fetchSpy)).toHaveLength(0);
  });

  it('tells how long to wait when the receipt quota is exhausted', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': sale('paid', [attempt('paid', 'none')]),
      'GET /sales/sale-1/receipt': {
        status: 429,
        body: { detail: 'quota', retry_after_seconds: 42 },
      },
    });
    const share = jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: Share.sharedAction, activityType: undefined });
    await openCharge();

    await fireEvent.press(await screen.findByTestId('charge-share-receipt'));

    expect(await screen.findByTestId('charge-receipt-quota')).toHaveTextContent(/42 segundos/);
    expect(share).not.toHaveBeenCalled();
  });

  it('names the server reference when the receipt cannot be prepared', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': sale('paid', [attempt('paid', 'none')]),
      'GET /sales/sale-1/receipt': {
        status: 500,
        body: { detail: 'error', reference: 'REQ-7Q2M' },
      },
    });
    const share = jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: Share.sharedAction, activityType: undefined });
    await openCharge();

    await fireEvent.press(await screen.findByTestId('charge-share-receipt'));

    expect(await screen.findByTestId('charge-receipt-failed')).toHaveTextContent(/REQ-7Q2M/);
    expect(screen.getByTestId('charge-receipt-failed')).toHaveTextContent(/El cobro no cambió/);
    expect(share).not.toHaveBeenCalled();
  });

  it('stays on the same charge without changes or delivery claims when the share sheet is dismissed', async () => {
    const fetchSpy = routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': sale('paid', [attempt('paid', 'none')]),
      'GET /sales/sale-1/receipt': receipt(false),
    });
    const share = jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: Share.dismissedAction, activityType: undefined });
    await openCharge();

    await fireEvent.press(await screen.findByTestId('charge-share-receipt'));

    await settledShareButton();
    expect(share).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('charge-received')).toBeOnTheScreen();
    expect(screen.queryByTestId('charge-receipt-share-failed')).toBeNull();
    expect(nonReadRequests(fetchSpy)).toHaveLength(0);
  });

  it('explains a share sheet failure and keeps the charge unchanged', async () => {
    const fetchSpy = routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': sale('paid', [attempt('paid', 'none')]),
      'GET /sales/sale-1/receipt': receipt(false),
    });
    jest.spyOn(Share, 'share').mockRejectedValue(new Error('no share target'));
    await openCharge();

    await fireEvent.press(await screen.findByTestId('charge-share-receipt'));

    expect(await screen.findByTestId('charge-receipt-share-failed')).toHaveTextContent(
      /No se pudo abrir/,
    );
    await settledShareButton();
    expect(screen.getByTestId('charge-received')).toBeOnTheScreen();
    expect(nonReadRequests(fetchSpy)).toHaveLength(0);
  });

  it('says the receipt could not be read without a connection and shares nothing', async () => {
    const fetchSpy = routeFetch({
      'GET /auth/me': me,
      'GET /sales/sale-1': sale('paid', [attempt('paid', 'none')]),
      'GET /sales/sale-1/receipt': 'offline',
    });
    const share = jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: Share.sharedAction, activityType: undefined });
    await openCharge();

    await fireEvent.press(await screen.findByTestId('charge-share-receipt'));

    expect(await screen.findByTestId('charge-receipt-unreachable')).toHaveTextContent(
      /Revisa tu internet/,
    );
    expect(share).not.toHaveBeenCalled();
    expect(nonReadRequests(fetchSpy)).toHaveLength(0);
  });
});
