import { formatMXN } from './money';

export type SummaryCounts = {
  received_amount_cents: number;
  currency: 'MXN';
  transfer_count: number;
  covered_sale_count: number;
  review_sale_count: number;
  open_exception_count: number;
};

export type ReceivedSummary = {
  title: string;
  amount: string;
  transfers: string;
  coveredSales: string;
  attention: string | null;
};

const count = (value: number, singular: string, plural: string): string =>
  `${value} ${value === 1 ? singular : plural}`;

const attentionLine = (reviews: number, exceptions: number): string | null => {
  const parts = [
    reviews > 0 ? count(reviews, 'venta en revisión', 'ventas en revisión') : null,
    exceptions > 0 ? count(exceptions, 'incidencia abierta', 'incidencias abiertas') : null,
  ].filter((part): part is string => part !== null);
  return parts.length > 0 ? parts.join(' · ') : null;
};

export const toReceivedSummary = (summary: SummaryCounts): ReceivedSummary => ({
  title: 'Recibido',
  amount: formatMXN(summary.received_amount_cents),
  transfers: count(summary.transfer_count, 'transferencia', 'transferencias'),
  coveredSales: count(summary.covered_sale_count, 'venta cubierta', 'ventas cubiertas'),
  attention: attentionLine(summary.review_sale_count, summary.open_exception_count),
});
