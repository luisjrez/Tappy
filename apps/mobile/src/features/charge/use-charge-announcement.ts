import { useEffect, useRef } from 'react';
import { AccessibilityInfo } from 'react-native';

import { chargeAnnouncement } from '@/charge/charge-announcement';
import type { ChargeFollowState } from '@/domain/follow-up';

export const useChargeAnnouncement = (state: ChargeFollowState | null, amountCents: number) => {
  const previous = useRef<ChargeFollowState | null>(null);
  useEffect(() => {
    if (state === null || state === previous.current) {
      return;
    }
    const first = previous.current === null;
    previous.current = state;
    const message = chargeAnnouncement(state, amountCents);
    if (!first && message !== null) {
      AccessibilityInfo.announceForAccessibility(message);
    }
  }, [state, amountCents]);
};
