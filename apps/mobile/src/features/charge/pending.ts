import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMemo } from 'react';

import { createChargeRecoveryStore, type ChargeRecoveryStore } from '@/charge/charge-recovery';
import { createPendingSaleStore, type PendingSaleStore } from '@/charge/pending-sale';
import { useSession } from '@/session/session-context';

export const usePendingSaleStore = (): PendingSaleStore | null => {
  const { state, storageScope } = useSession();
  const reference = state.status === 'signed_in' ? state.identity.reference : null;
  return useMemo(
    () =>
      reference === null ? null : createPendingSaleStore(AsyncStorage, storageScope, reference),
    [reference, storageScope],
  );
};

export const useChargeRecoveryStore = (): ChargeRecoveryStore | null => {
  const { state, storageScope } = useSession();
  const reference = state.status === 'signed_in' ? state.identity.reference : null;
  return useMemo(
    () =>
      reference === null ? null : createChargeRecoveryStore(AsyncStorage, storageScope, reference),
    [reference, storageScope],
  );
};
