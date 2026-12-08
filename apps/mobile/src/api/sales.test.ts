import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { createSale } from './sales';

const example = (name: string): unknown => {
  const file = join(__dirname, '..', '..', '..', 'backend', 'contracts', 'api', 'examples', name);
  const parsed: unknown = JSON.parse(readFileSync(file, 'utf8'));
  return typeof parsed === 'object' && parsed !== null && 'body' in parsed ? parsed.body : null;
};

const answer = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

const body = { merchant_id: 'm-1', amount_cents: 30000, concept: 'Pedido 45' };

describe('createSale', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('sends the body with its idempotency key and reads the published sale', async () => {
    const fetchSpy = jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(answer(201, example('sale-created.json')));

    const result = await createSale('https://api.example.test', 'token', body, 'key-12345678');

    expect(result).toEqual({
      ok: true,
      replayed: false,
      sale: {
        id: '0d3c5e1a-7b2f-4c8e-9a1d-000000000001',
        reference: 'K7Q2M9X4TB',
        amountCents: 30000,
        concept: 'Pedido 45',
        status: 'open',
        beneficiaryName: 'Tienda Demo A SA de CV',
        maskedAccount: '**************6782',
        covered: false,
        confirmedAmountCents: 0,
        latestAttempt: null,
        attemptCount: 0,
        transfers: [],
        exceptions: [],
      },
    });
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe('https://api.example.test/sales');
    expect(init?.body).toBe(JSON.stringify(body));
    expect(new Headers(init?.headers).get('Idempotency-Key')).toBe('key-12345678');
  });

  it('recognises a replay of the same request', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValueOnce(answer(200, example('sale-repeated.json')));

    const result = await createSale('https://api.example.test', 'token', body, 'key-12345678');

    expect(result.ok && result.replayed).toBe(true);
  });

  it('passes a key conflict through', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(answer(409, example('error-idempotency-conflict.json')));

    expect(await createSale('https://api.example.test', 'token', body, 'key-12345678')).toEqual({
      ok: false,
      kind: 'conflict',
      status: 409,
    });
  });
});
