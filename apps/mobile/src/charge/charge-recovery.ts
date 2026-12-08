import { isRecord, stringField } from '@/lib/guards';

import type { KeyValueStorage } from './pending-sale';

export type PendingAttempt = {
  saleId: string;
  idempotencyKey: string;
};

export type ChargeRecovery = {
  activeSaleId: string | null;
  pendingAttempt: PendingAttempt | null;
};

const empty: ChargeRecovery = { activeSaleId: null, pendingAttempt: null };

const parsePendingAttempt = (value: unknown): PendingAttempt | null => {
  const saleId = stringField(value, 'saleId');
  const idempotencyKey = stringField(value, 'idempotencyKey');
  return saleId && idempotencyKey ? { saleId, idempotencyKey } : null;
};

const parseRecovery = (raw: string): ChargeRecovery => {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return empty;
  }
  const activeSaleId = stringField(value, 'activeSaleId') ?? null;
  const pendingAttempt = parsePendingAttempt(isRecord(value) ? value.pendingAttempt : undefined);
  return activeSaleId === null ? empty : { activeSaleId, pendingAttempt };
};

export const createChargeRecoveryStore = (
  storage: KeyValueStorage,
  environment: string,
  identityReference: string,
) => {
  const key = `tappy.charge-recovery.${environment}.${identityReference}`;

  const load = async (): Promise<ChargeRecovery> => {
    const raw = await storage.getItem(key);
    return raw === null ? empty : parseRecovery(raw);
  };

  const save = (recovery: ChargeRecovery) =>
    recovery.activeSaleId === null
      ? storage.removeItem(key)
      : storage.setItem(key, JSON.stringify(recovery));

  return {
    load,
    rememberActiveSale: async (saleId: string) => {
      const current = await load();
      await save({
        activeSaleId: saleId,
        pendingAttempt: current.pendingAttempt?.saleId === saleId ? current.pendingAttempt : null,
      });
    },
    rememberPendingAttempt: (pendingAttempt: PendingAttempt) =>
      save({ activeSaleId: pendingAttempt.saleId, pendingAttempt }),
    resolvePendingAttempt: async () => {
      const current = await load();
      await save({ ...current, pendingAttempt: null });
    },
    forgetSale: async (saleId: string) => {
      const current = await load();
      if (current.activeSaleId === saleId) {
        await save(empty);
      }
    },
  };
};

export type ChargeRecoveryStore = ReturnType<typeof createChargeRecoveryStore>;
