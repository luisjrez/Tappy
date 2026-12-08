import { contractExample } from '@/test-utils/contract-examples';

import { requestQrAttempt } from './attempts';
import { readSale } from './sales';

const apiUrl = 'https://api.example.test';

const respond = (example: { status: number; body: unknown }) =>
  jest
    .spyOn(global, 'fetch')
    .mockResolvedValueOnce(new Response(JSON.stringify(example.body), { status: example.status }));

describe('attempts api', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('asks for a QR attempt with its idempotency key and keeps the exact payload', async () => {
    const fetchSpy = respond(contractExample('attempt-qr-pending.json'));

    const result = await requestQrAttempt(apiUrl, 'token', 'sale-1', 'key-12345678');

    expect(result).toEqual({
      ok: true,
      attempt: {
        id: '0d3c5e1a-7b2f-4c8e-9a1d-000000000003',
        status: 'pending',
        nextAction: 'show_qr',
        qrPayload: '{"TYP":1,"v":"01","ic":0,"IDC":"AB12CD34EF"}',
        expiresAt: '2026-11-30T18:06:00Z',
        simulated: false,
        latePaymentPossible: false,
      },
    });
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe(`${apiUrl}/sales/sale-1/attempts`);
    expect(init?.body).toBe(JSON.stringify({ method: 'qr' }));
    expect(new Headers(init?.headers).get('Idempotency-Key')).toBe('key-12345678');
  });

  it('accepts an uncertain attempt that is still being verified', async () => {
    respond(contractExample('attempt-reconciling.json'));

    const result = await requestQrAttempt(apiUrl, 'token', 'sale-1', 'key-12345678');

    expect(result.ok && result.attempt.nextAction).toBe('wait_for_verification');
    expect(result.ok && result.attempt.qrPayload).toBeNull();
  });

  it('reads the latest attempt and coverage of a paid sale', async () => {
    respond(contractExample('sale-paid.json'));

    const result = await readSale(apiUrl, 'token', 'sale-1');

    expect(result.ok && result.sale.status).toBe('paid');
    expect(result.ok && result.sale.covered).toBe(true);
    expect(result.ok && result.sale.latestAttempt?.status).toBe('paid');
    expect(result.ok && result.sale.latestAttempt?.nextAction).toBe('none');
  });

  it('reads a sale without attempts', async () => {
    respond(contractExample('sale-created.json'));

    const result = await readSale(apiUrl, 'token', 'sale-1');

    expect(result.ok && result.sale.latestAttempt).toBeNull();
  });
});

describe('sale detail parsing', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('reads transfers and exceptions of a sale', async () => {
    const paid = contractExample('sale-paid.json');
    const body = paid.body;
    const withException =
      typeof body === 'object' && body !== null
        ? {
            ...body,
            status: 'review',
            exceptions: [
              {
                id: 'exc-1',
                reason: 'amount_mismatch',
                expected_amount_cents: 30000,
                received_amount_cents: 29000,
                created_at: '2026-11-30T18:05:00Z',
                resolved_at: null,
              },
            ],
          }
        : body;
    respond({ status: 200, body: withException });

    const result = await readSale(apiUrl, 'token', 'sale-1');

    expect(result.ok && result.sale.transfers.length).toBe(1);
    expect(result.ok && result.sale.transfers[0].amountCents).toBe(30000);
    expect(result.ok && result.sale.exceptions).toEqual([
      {
        id: 'exc-1',
        reason: 'amount_mismatch',
        expectedAmountCents: 30000,
        receivedAmountCents: 29000,
        createdAt: '2026-11-30T18:05:00Z',
        resolvedAt: null,
      },
    ]);
  });
});
