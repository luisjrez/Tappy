import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { isRecord } from '@/lib/guards';

import { readReceipt } from './receipt';

const published = (): Record<string, unknown> => {
  const file = join(
    __dirname,
    '..',
    '..',
    '..',
    'backend',
    'contracts',
    'api',
    'examples',
    'receipt.json',
  );
  const parsed: unknown = JSON.parse(readFileSync(file, 'utf8'));
  const body = isRecord(parsed) ? parsed.body : null;
  return isRecord(body) ? body : {};
};

const answer = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

describe('readReceipt', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('reads the published receipt without the provider transaction id', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValueOnce(answer(200, published()));

    const result = await readReceipt('https://api.example.test', 'token', 'sale-1');

    expect(fetchSpy.mock.calls[0]?.[0]).toBe('https://api.example.test/sales/sale-1/receipt');
    expect(result).toEqual({
      ok: true,
      receipt: {
        saleReference: 'K7Q2M9X4TB',
        merchantName: 'Tienda Demo A',
        beneficiaryName: 'Tienda Demo A SA de CV',
        maskedAccount: '**************6782',
        amountCents: 30000,
        concept: 'Pedido 45',
        datedAt: '2026-11-18T11:06:40Z',
        datedBy: 'bank',
        simulated: false,
        underReview: false,
      },
    });
  });

  it('dates the receipt by reception when the bank date is missing', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValueOnce(
      answer(200, {
        ...published(),
        paid_at: null,
        dated_by: 'reception',
      }),
    );

    const result = await readReceipt('https://api.example.test', 'token', 'sale-1');

    expect(result.ok && result.receipt.datedAt).toBe('2026-11-30T18:00:00Z');
    expect(result.ok && result.receipt.datedBy).toBe('reception');
  });

  it('labels the date as a reception date when the bank date is announced but missing', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(answer(200, { ...published(), paid_at: null, dated_by: 'bank' }));

    const result = await readReceipt('https://api.example.test', 'token', 'sale-1');

    expect(result.ok && result.receipt.datedAt).toBe('2026-11-30T18:00:00Z');
    expect(result.ok && result.receipt.datedBy).toBe('reception');
  });

  it('reports a sale without confirmed reception as not found', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValueOnce(answer(404, { detail: 'not found' }));

    const result = await readReceipt('https://api.example.test', 'token', 'sale-1');

    expect(result).toEqual({ ok: false, kind: 'not_found', status: 404 });
  });

  it('rejects a receipt in another currency or with missing fields', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(answer(200, { ...published(), currency: 'USD' }))
      .mockResolvedValueOnce(answer(200, { sale_reference: 'K7Q2M9X4TB' }));

    expect(await readReceipt('https://api.example.test', 'token', 'sale-1')).toEqual({
      ok: false,
      kind: 'malformed',
    });
    expect(await readReceipt('https://api.example.test', 'token', 'sale-1')).toEqual({
      ok: false,
      kind: 'malformed',
    });
  });
});
