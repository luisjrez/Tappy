import { forgetDemoData } from './demo-storage';

const storageWith = (keys: string[]) => {
  const values = new Set(keys);
  return {
    values,
    getAllKeys: async () => [...values],
    multiRemove: async (removed: readonly string[]) => {
      removed.forEach((key) => values.delete(key));
    },
  };
};

describe('forgetDemoData', () => {
  it('forgets only what the demo environment stored', async () => {
    const storage = storageWith([
      'tappy.charge-recovery.demo.demo-operator',
      'tappy.pending-sale.demo.demo-operator',
      'tappy.pending-sale.preview.ref.demo.a',
      'tappy.charge-recovery.development.demo.ref',
      'other.app.demo.key',
    ]);

    await forgetDemoData(storage);

    expect([...storage.values]).toEqual([
      'tappy.pending-sale.preview.ref.demo.a',
      'tappy.charge-recovery.development.demo.ref',
      'other.app.demo.key',
    ]);
  });
});
