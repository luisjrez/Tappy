import { routeFetch } from '@/test-utils/fetch-routes';

import { createPendingSaleStore, type PendingSale } from './pending-sale';
import { submitSale } from './submit-sale';

const apiUrl = 'https://api.example.test';

const memoryStore = () => {
  const values = new Map<string, string>();
  return createPendingSaleStore(
    {
      getItem: async (key) => values.get(key) ?? null,
      setItem: async (key, value) => {
        values.set(key, value);
      },
      removeItem: async (key) => {
        values.delete(key);
      },
    },
    'test',
    'ref-a',
  );
};

const pending: PendingSale = {
  idempotencyKey: 'key-12345678',
  body: { merchant_id: 'm-1', amount_cents: 30010, concept: 'Pedido de pan' },
};

const sale = {
  id: 'sale-1',
  merchant_id: 'm-1',
  reference: 'K7Q2M9X4TB',
  amount_cents: 30010,
  currency: 'MXN',
  concept: 'Pedido de pan',
  status: 'open',
  beneficiary_name: 'Panadería Aurora SA de CV',
  masked_account: '**************4821',
  created_at: '2026-12-08T18:00:00Z',
  attempts: [],
  confirmed_amount_cents: 0,
  covered: false,
  transfers: [],
  exceptions: [],
};

describe('submitSale', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('keeps the request until the server confirms the sale, then forgets it', async () => {
    const store = memoryStore();
    let storedDuringRequest: PendingSale | null = null;
    jest.spyOn(global, 'fetch').mockImplementation(async () => {
      storedDuringRequest = await store.load();
      return new Response(JSON.stringify(sale), { status: 201 });
    });

    const result = await submitSale(apiUrl, 'token', store, pending);

    expect(storedDuringRequest).toEqual(pending);
    expect(result).toEqual({ kind: 'created', saleId: 'sale-1', reference: 'K7Q2M9X4TB' });
    expect(await store.load()).toBeNull();
  });

  it('keeps the same request when the answer is lost so it can be repeated', async () => {
    const store = memoryStore();
    routeFetch({ 'POST /sales': 'offline' });

    expect(await submitSale(apiUrl, 'token', store, pending)).toEqual({ kind: 'uncertain' });
    expect(await store.load()).toEqual(pending);
  });

  it('treats an unexpected server error as uncertain, never as failed', async () => {
    const store = memoryStore();
    routeFetch({ 'POST /sales': { status: 500, body: { detail: 'x', reference: 'req-1' } } });

    expect(await submitSale(apiUrl, 'token', store, pending)).toEqual({
      kind: 'uncertain',
      reference: 'req-1',
    });
    expect(await store.load()).toEqual(pending);
  });

  it('reports a conflict without retrying under a new key and stops repeating it', async () => {
    const store = memoryStore();
    const fetchSpy = routeFetch({ 'POST /sales': { status: 409, body: { detail: 'conflict' } } });

    expect(await submitSale(apiUrl, 'token', store, pending)).toEqual({ kind: 'conflict' });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(await store.load()).toBeNull();
  });

  it('forgets a request the server rejected as invalid because nothing was created', async () => {
    const store = memoryStore();
    routeFetch({
      'POST /sales': {
        status: 422,
        body: { detail: 'Amount must be a whole number of centavos between 1 and 100000000' },
      },
    });

    expect(await submitSale(apiUrl, 'token', store, pending)).toEqual({ kind: 'rejected' });
    expect(await store.load()).toBeNull();
  });

  it('explains a blocked receiver and forgets the request', async () => {
    const store = memoryStore();
    routeFetch({ 'POST /sales': { status: 403, body: { detail: 'blocked' } } });

    expect(await submitSale(apiUrl, 'token', store, pending)).toEqual({ kind: 'forbidden' });
    expect(await store.load()).toBeNull();
  });

  it('keeps the request when the session ended so it can be resumed after signing in', async () => {
    const store = memoryStore();
    routeFetch({ 'POST /sales': { status: 401, body: { detail: 'Invalid token' } } });

    expect(await submitSale(apiUrl, 'token', store, pending)).toEqual({ kind: 'session_ended' });
    expect(await store.load()).toEqual(pending);
  });
});
