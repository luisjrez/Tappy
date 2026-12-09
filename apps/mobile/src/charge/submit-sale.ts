import { createSale } from '@/api/sales';

import type { PendingSale, PendingSaleStore } from './pending-sale';

export type SubmitSaleResult =
  | { kind: 'created'; saleId: string; reference: string }
  | { kind: 'uncertain'; reference?: string }
  | { kind: 'conflict' }
  | { kind: 'rejected' }
  | { kind: 'forbidden' }
  | { kind: 'session_ended' };

export const submitSale = async (
  apiUrl: string,
  accessToken: string,
  store: PendingSaleStore,
  pending: PendingSale,
): Promise<SubmitSaleResult> => {
  await store.save(pending);
  const result = await createSale(apiUrl, accessToken, pending.body, pending.idempotencyKey);
  if (result.ok) {
    await store.clear();
    return { kind: 'created', saleId: result.sale.id, reference: result.sale.reference };
  }
  switch (result.kind) {
    case 'conflict':
      await store.clear();
      return { kind: 'conflict' };
    case 'invalid':
      await store.clear();
      return { kind: 'rejected' };
    case 'forbidden':
    case 'not_found':
      await store.clear();
      return { kind: 'forbidden' };
    case 'unauthenticated':
      return { kind: 'session_ended' };
    case 'server':
      return result.reference === null
        ? { kind: 'uncertain' }
        : { kind: 'uncertain', reference: result.reference };
    default:
      return { kind: 'uncertain' };
  }
};
