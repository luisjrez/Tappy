import type { Transfer } from '@/api/sales';

import { businessTimeZone } from './calendar-date';
import { localDate } from './history-days';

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

export const expiryTime = (instant: string): string => timeFormatter.format(new Date(instant));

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

export type DetailItem = { key: string; label: string; value: string; wide?: boolean };

const HALF_CELL_CHARACTERS = 15;

type ReceivedSale = { reference: string; concept: string | null; transfers: Transfer[] };

const paidDate = (paidAt: string, today: string): string => {
  const date = dateFormatter.format(new Date(paidAt)).replace('.', '');
  return localDate(paidAt) === today ? `Hoy, ${date}` : date;
};

const paymentDetails = (transfer: Transfer | undefined, today: string): DetailItem[] => {
  if (transfer === undefined) {
    return [];
  }
  const paidInstant = transfer.occurredAt ?? transfer.receivedAt;
  const paidAt = new Date(paidInstant);
  return [
    { key: 'date', label: 'Fecha', value: paidDate(paidInstant, today) },
    { key: 'time', label: 'Hora', value: timeFormatter.format(paidAt) },
  ];
};

export const receivedDetails = (sale: ReceivedSale, today: string): DetailItem[] => {
  const transfer = sale.transfers.at(-1);
  const tracking = transfer?.providerTransactionId ?? null;
  return [
    ...paymentDetails(transfer, today),
    { key: 'method', label: 'Método', value: 'QR CoDi' },
    ...(sale.concept === null ? [] : [{ key: 'concept', label: 'Concepto', value: sale.concept }]),
    { key: 'reference', label: 'Referencia', value: sale.reference },
    ...(tracking === null
      ? []
      : [
          {
            key: 'tracking',
            label: 'Clave de rastreo',
            value: tracking,
            wide: tracking.length > HALF_CELL_CHARACTERS,
          },
        ]),
  ];
};
