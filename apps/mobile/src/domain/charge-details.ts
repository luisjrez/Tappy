import type { Transfer } from '@/api/sales';

import { businessTimeZone } from './calendar-date';

const timeFormatter = new Intl.DateTimeFormat('es-MX', {
  timeZone: businessTimeZone,
  hour: 'numeric',
  minute: '2-digit',
});

const dateFormatter = new Intl.DateTimeFormat('es-MX', {
  timeZone: businessTimeZone,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const MINUTE_MS = 60_000;

const remainingText = (left: number): string => {
  if (left <= 0) {
    return 'Ya venció';
  }
  const minutes = Math.ceil(left / MINUTE_MS);
  return minutes > 1 ? `Vence en ${minutes} min` : 'Vence en menos de 1 min';
};

export type ExpiryNotice = { remaining: string; time: string };

export const expiryNotice = (expiresAt: string | null, now: Date): ExpiryNotice | null => {
  if (expiresAt === null) {
    return null;
  }
  const expiry = new Date(expiresAt);
  const left = expiry.getTime() - now.getTime();
  return {
    remaining: remainingText(left),
    time: timeFormatter.format(expiry),
  };
};

export type DetailItem = { key: string; label: string; value: string; wide: boolean };

type ReceivedSale = { reference: string; concept: string | null; transfers: Transfer[] };

const paymentDetails = (transfer: Transfer | undefined): DetailItem[] => {
  if (transfer === undefined) {
    return [];
  }
  const paidAt = new Date(transfer.occurredAt ?? transfer.receivedAt);
  return [
    {
      key: 'date',
      label: 'Fecha',
      value: dateFormatter.format(paidAt).replace('.', ''),
      wide: false,
    },
    { key: 'time', label: 'Hora', value: timeFormatter.format(paidAt), wide: false },
  ];
};

export const receivedDetails = (sale: ReceivedSale): DetailItem[] => {
  const transfer = sale.transfers.at(-1);
  const tracking = transfer?.providerTransactionId ?? null;
  return [
    ...paymentDetails(transfer),
    { key: 'method', label: 'Método', value: 'QR CoDi', wide: false },
    ...(sale.concept === null
      ? []
      : [{ key: 'concept', label: 'Concepto', value: sale.concept, wide: false }]),
    { key: 'reference', label: 'Referencia', value: sale.reference, wide: false },
    ...(tracking === null
      ? []
      : [{ key: 'tracking', label: 'Clave de rastreo', value: tracking, wide: true }]),
  ];
};
