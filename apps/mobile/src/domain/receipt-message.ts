import { formatMXN } from './money';
import type { DateBasis, Receipt } from './receipt';
import { lastDigits } from './receiver-status';

const dateFormatter = new Intl.DateTimeFormat('es-MX', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'America/Mexico_City',
});

const reviewWarning =
  'En revisión: este cobro tiene una incidencia abierta y aún no debe tratarse como recibido.';

const opening = (receipt: Receipt): string[] =>
  receipt.underReview
    ? [`Cobro en revisión · ${receipt.merchantName}`, reviewWarning]
    : [`Comprobante de recepción · ${receipt.merchantName}`];

const dateLabels: Record<DateBasis, string> = {
  bank: 'Fecha del banco',
  reception: 'Fecha de recepción',
};

export const receiptMessage = (receipt: Receipt): string =>
  [
    ...opening(receipt),
    `Referencia: ${receipt.saleReference}`,
    `Monto recibido: ${formatMXN(receipt.amountCents)}`,
    receipt.concept === null ? null : `Concepto: ${receipt.concept}`,
    `${dateLabels[receipt.datedBy]}: ${dateFormatter.format(new Date(receipt.datedAt))}`,
    `Cuenta: ${receipt.beneficiaryName} · ···· ${lastDigits(receipt.maskedAccount)}`,
    receipt.simulated ? 'Simulado: no corresponde a dinero real.' : null,
    'No es un comprobante fiscal.',
  ]
    .filter((line): line is string => line !== null)
    .join('\n');
