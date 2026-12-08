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
