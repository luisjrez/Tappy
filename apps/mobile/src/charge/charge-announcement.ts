import { useEffect, useRef } from 'react';
import { AccessibilityInfo } from 'react-native';

import type { ChargeFollowState } from '@/domain/follow-up';
import { spokenMXN } from '@/domain/money';

export const chargeAnnouncement = (
  state: ChargeFollowState,
  amountCents: number,
): string | null => {
  switch (state) {
    case 'preparing':
    case 'refreshing':
      return 'Preparando el QR.';
    case 'waiting_payment':
      return `QR listo para cobrar ${spokenMXN(amountCents)}.`;
    case 'verifying':
      return 'Comprobando con el banco. No cobres de nuevo ni entregues el pedido todavía.';
    case 'received':
      return `Pago recibido: ${spokenMXN(amountCents)}. Ya puedes entregar el pedido.`;
    case 'under_review':
      return 'Cobro en revisión. No lo trates como recibido.';
    case 'retry_available':
      return 'Este QR ya no está vigente. Puedes generar uno nuevo para el mismo cobro.';
    case 'unknown':
      return 'Estado desconocido. No repitas el cobro.';
    case 'no_attempt':
      return null;
  }
};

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
