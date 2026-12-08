import { createPendingSaleStore } from './pending-sale';

const memory = () => {
  const values = new Map<string, string>();
  return {
    values,
    storage: {
      getItem: async (key: string) => values.get(key) ?? null,
      setItem: async (key: string, value: string) => {
        values.set(key, value);
      },
      removeItem: async (key: string) => {
        values.delete(key);
      },
    },
  };
};

const pending = {
  idempotencyKey: 'key-12345678',
  body: { merchant_id: 'm-1', amount_cents: 30010, concept: 'Pedido de pan' },
};

describe('pending sale store', () => {
  it('keeps the request of each operator and environment apart', async () => {
    const { storage } = memory();
    const operatorA = createPendingSaleStore(storage, 'development', 'ref-a');
    const operatorB = createPendingSaleStore(storage, 'development', 'ref-b');

    await operatorA.save(pending);

    expect(await operatorA.load()).toEqual(pending);
    expect(await operatorB.load()).toBeNull();
  });

  it('forgets the request once it is resolved', async () => {
    const { storage } = memory();
    const store = createPendingSaleStore(storage, 'development', 'ref-a');
    await store.save(pending);

    await store.clear();

    expect(await store.load()).toBeNull();
  });

  it('ignores stored data that is not a pending sale', async () => {
    const { storage, values } = memory();
    values.set('tappy.pending-sale.development.ref-a', '{"idempotencyKey":3}');

    expect(await createPendingSaleStore(storage, 'development', 'ref-a').load()).toBeNull();
  });
});
