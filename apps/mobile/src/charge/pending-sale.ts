import { isRecord, numberField, stringField } from '@/lib/guards';

export type SaleRequestBody = {
  merchant_id: string;
  amount_cents: number;
  concept: string | null;
};

export type PendingSale = {
  idempotencyKey: string;
  body: SaleRequestBody;
};

export type KeyValueStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

const parseBody = (value: unknown): SaleRequestBody | null => {
  const merchantId = stringField(value, 'merchant_id');
  const amountCents = numberField(value, 'amount_cents');
  const concept = isRecord(value) ? value.concept : undefined;
  if (
    !merchantId ||
    amountCents === undefined ||
    !Number.isInteger(amountCents) ||
    (concept !== null && typeof concept !== 'string')
  ) {
    return null;
  }
  return { merchant_id: merchantId, amount_cents: amountCents, concept };
};

const parsePending = (raw: string): PendingSale | null => {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  const idempotencyKey = stringField(value, 'idempotencyKey');
  const body = parseBody(isRecord(value) ? value.body : undefined);
  return idempotencyKey && body ? { idempotencyKey, body } : null;
};

export const createPendingSaleStore = (
  storage: KeyValueStorage,
  environment: string,
  identityReference: string,
) => {
  const key = `tappy.pending-sale.${environment}.${identityReference}`;
  return {
    load: async (): Promise<PendingSale | null> => {
      const raw = await storage.getItem(key);
      return raw === null ? null : parsePending(raw);
    },
    save: (pending: PendingSale) => storage.setItem(key, JSON.stringify(pending)),
    clear: () => storage.removeItem(key),
  };
};

export type PendingSaleStore = ReturnType<typeof createPendingSaleStore>;
