import { ApiProblem } from '@/api/problem';
import { routeFetch } from '@/test-utils/fetch-routes';

import { confirmCharge } from './confirm-charge';
import { createPendingSaleStore, type PendingSale } from './pending-sale';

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
  body: { merchant_id: 'm-1', amount_cents: 4550, concept: 'Pastel' },
};

describe('confirmCharge', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('keeps the request when the token cannot be renewed offline so it survives a restart', async () => {
    const store = memoryStore();
    const fetchSpy = jest.spyOn(global, 'fetch');

    const result = await confirmCharge({
      apiUrl: 'https://api.example.test',
      store,
      pending,
      getToken: () => Promise.reject(new ApiProblem({ ok: false, kind: 'network' })),
    });

    expect(result).toEqual({ kind: 'uncertain' });
    expect(await store.load()).toEqual(pending);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('submits with the token once the request is stored', async () => {
    const store = memoryStore();
    routeFetch({ 'POST /sales': { status: 409, body: { detail: 'conflict' } } });

    expect(
      await confirmCharge({
        apiUrl: 'https://api.example.test',
        store,
        pending,
        getToken: async () => 'token',
      }),
    ).toEqual({ kind: 'conflict' });
  });

  it('reports an ended session and keeps the request for the next sign in', async () => {
    const store = memoryStore();

    const result = await confirmCharge({
      apiUrl: 'https://api.example.test',
      store,
      pending,
      getToken: () => Promise.reject(new ApiProblem({ ok: false, kind: 'session_ended' })),
    });

    expect(result).toEqual({ kind: 'session_ended' });
    expect(await store.load()).toEqual(pending);
  });
});
