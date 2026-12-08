import { createChargeRecoveryStore } from './charge-recovery';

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

describe('charge recovery store', () => {
  it('remembers the charge in progress of each operator apart', async () => {
    const { storage } = memory();
    const operatorA = createChargeRecoveryStore(storage, 'development', 'ref-a');
    const operatorB = createChargeRecoveryStore(storage, 'development', 'ref-b');

    await operatorA.rememberActiveSale('sale-1');

    expect(await operatorA.load()).toEqual({ activeSaleId: 'sale-1', pendingAttempt: null });
    expect(await operatorB.load()).toEqual({ activeSaleId: null, pendingAttempt: null });
  });

  it('keeps the attempt request of a sale until it is resolved', async () => {
    const { storage } = memory();
    const store = createChargeRecoveryStore(storage, 'development', 'ref-a');

    await store.rememberPendingAttempt({ saleId: 'sale-1', idempotencyKey: 'key-12345678' });
    expect(await store.load()).toEqual({
      activeSaleId: 'sale-1',
      pendingAttempt: { saleId: 'sale-1', idempotencyKey: 'key-12345678' },
    });

    await store.resolvePendingAttempt();
    expect(await store.load()).toEqual({ activeSaleId: 'sale-1', pendingAttempt: null });
  });

  it('forgets the charge once it reaches a final state', async () => {
    const { storage } = memory();
    const store = createChargeRecoveryStore(storage, 'development', 'ref-a');
    await store.rememberPendingAttempt({ saleId: 'sale-1', idempotencyKey: 'key-12345678' });

    await store.forgetSale('sale-1');

    expect(await store.load()).toEqual({ activeSaleId: null, pendingAttempt: null });
  });

  it('does not forget a different charge than the one in progress', async () => {
    const { storage } = memory();
    const store = createChargeRecoveryStore(storage, 'development', 'ref-a');
    await store.rememberActiveSale('sale-2');

    await store.forgetSale('sale-1');

    expect(await store.load()).toEqual({ activeSaleId: 'sale-2', pendingAttempt: null });
  });

  it('ignores stored data that is not a recovery record', async () => {
    const { storage, values } = memory();
    values.set('tappy.charge-recovery.development.ref-a', '{"activeSaleId":7}');

    expect(await createChargeRecoveryStore(storage, 'development', 'ref-a').load()).toEqual({
      activeSaleId: null,
      pendingAttempt: null,
    });
  });
});
