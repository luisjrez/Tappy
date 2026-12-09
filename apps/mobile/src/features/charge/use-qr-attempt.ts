import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';

import { requestQrAttempt } from '@/api/attempts';
import type { SaleSummary } from '@/api/sales';
import { chargeStateOf } from '@/charge/charge-state';
import type { ChargeRecoveryStore } from '@/charge/charge-recovery';
import { createIdempotencyKey } from '@/domain/idempotency';
import { useSession } from '@/session/session-context';

import { chargeRecoveryKey } from './active-charge-banner';
import { useChargeRecoveryStore } from './pending';
import { saleKey } from './queries';

export type QrRequest = { kind: 'idle' } | { kind: 'requesting' } | { kind: 'uncertain' };

const finalStates = new Set(['received', 'under_review']);

const syncActiveSale = (store: ChargeRecoveryStore, saleId: string, sale: SaleSummary) => {
  const state = chargeStateOf(sale);
  if (finalStates.has(state)) {
    return store.forgetSale(saleId);
  }
  return state === 'no_attempt' ? Promise.resolve() : store.rememberActiveSale(saleId);
};

export const useQrAttempt = (saleId: string, sale: SaleSummary | undefined) => {
  const queryClient = useQueryClient();
  const { apiUrl, authorizedCall } = useSession();
  const store = useChargeRecoveryStore();
  const [request, setRequest] = useState<QrRequest>({ kind: 'idle' });
  const key = useRef<string | null>(null);
  const inFlight = useRef(false);
  const recovered = useRef(false);

  const send = async (idempotencyKey: string) => {
    if (apiUrl === null || store === null || inFlight.current) {
      return;
    }
    inFlight.current = true;
    key.current = idempotencyKey;
    setRequest({ kind: 'requesting' });
    await store.rememberPendingAttempt({ saleId, idempotencyKey });
    try {
      const result = await authorizedCall((token) =>
        requestQrAttempt(apiUrl, token, saleId, idempotencyKey),
      );
      const settled = result.ok || result.kind === 'conflict' || result.kind === 'provider';
      if (settled) {
        key.current = null;
        await store.resolvePendingAttempt();
      }
      setRequest(settled ? { kind: 'idle' } : { kind: 'uncertain' });
    } catch {
      setRequest({ kind: 'uncertain' });
    } finally {
      inFlight.current = false;
    }
    await queryClient.invalidateQueries({ queryKey: saleKey(saleId) });
    await queryClient.invalidateQueries({ queryKey: chargeRecoveryKey });
  };

  useEffect(() => {
    if (sale === undefined || store === null || recovered.current) {
      return;
    }
    recovered.current = true;
    let active = true;
    const recover = async () => {
      const recovery = await store.load();
      const pending = recovery.pendingAttempt;
      if (!active || pending === null || pending.saleId !== saleId) {
        return;
      }
      if (sale.latestAttempt === null) {
        await send(pending.idempotencyKey);
      } else {
        await store.resolvePendingAttempt();
      }
    };
    recover().catch(() => undefined);
    return () => {
      active = false;
    };
  });

  useEffect(() => {
    if (sale === undefined || store === null) {
      return;
    }
    syncActiveSale(store, saleId, sale)
      .then(() => queryClient.invalidateQueries({ queryKey: chargeRecoveryKey }))
      .catch(() => undefined);
  }, [queryClient, sale, saleId, store]);

  const requestQr = () => {
    void send(key.current ?? createIdempotencyKey());
  };

  return { request, requestQr };
};
