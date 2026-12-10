import type { Transfer } from '@/api/sales';

const zone = 'America/Mexico_City';

const timeFormatter = new Intl.DateTimeFormat('es-MX', {
  timeZone: zone,
  hour: 'numeric',
  minute: '2-digit',
});

const dateFormatter = new Intl.DateTimeFormat('es-MX', {
  timeZone: zone,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const MINUTE_MS = 60_000;

export type ExpiryNotice = { remaining: string; time: string };

export const expiryNotice = (expiresAt: string | null, now: Date): ExpiryNotice | null => {
  if (expiresAt === null) {
    return null;
  }
  const expiry = new Date(expiresAt);
  const minutes = Math.ceil((expiry.getTime() - now.getTime()) / MINUTE_MS);
  return {
    remaining: minutes > 1 ? `Vence en ${minutes} min` : 'Vence en menos de 1 min',
    time: timeFormatter.format(expiry),
  };
};

export type DetailItem = { key: string; label: string; value: string };

type ReceivedSale = { reference: string; concept: string | null; transfers: Transfer[] };

const paymentDetails = (transfer: Transfer | undefined): DetailItem[] => {
  if (transfer === undefined) {
    return [];
  }
  const paidAt = new Date(transfer.occurredAt ?? transfer.receivedAt);
  return [
    { key: 'date', label: 'Fecha', value: dateFormatter.format(paidAt).replace('.', '') },
    { key: 'time', label: 'Hora', value: timeFormatter.format(paidAt) },
  ];
};

export const receivedDetails = (sale: ReceivedSale): DetailItem[] => {
  const transfer = sale.transfers.at(-1);
  const tracking = transfer?.providerTransactionId ?? null;
  return [
    ...paymentDetails(transfer),
    { key: 'method', label: 'Método', value: 'QR CoDi' },
    ...(sale.concept === null ? [] : [{ key: 'concept', label: 'Concepto', value: sale.concept }]),
    { key: 'reference', label: 'Referencia', value: sale.reference },
    ...(tracking === null ? [] : [{ key: 'tracking', label: 'Clave de rastreo', value: tracking }]),
  ];
};
