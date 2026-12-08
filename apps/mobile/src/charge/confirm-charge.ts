import { problemKind } from '@/api/problem';

import type { PendingSale, PendingSaleStore } from './pending-sale';
import { submitSale, type SubmitSaleResult } from './submit-sale';

type ConfirmChargeOptions = {
  apiUrl: string;
  store: PendingSaleStore;
  pending: PendingSale;
  getToken: () => Promise<string>;
};

export const confirmCharge = async ({
  apiUrl,
  store,
  pending,
  getToken,
}: ConfirmChargeOptions): Promise<SubmitSaleResult> => {
  await store.save(pending);
  let token: string;
  try {
    token = await getToken();
  } catch (error) {
    return problemKind(error) === 'session_ended'
      ? { kind: 'session_ended' }
      : { kind: 'uncertain' };
  }
  return submitSale(apiUrl, token, store, pending);
};
