import type { Attempt } from '@/api/attempts';
import type { SaleRow } from '@/api/history';
import type { SaleSummary } from '@/api/sales';

export const catalogAttempt = (overrides: Partial<Attempt> = {}): Attempt => ({
  id: 'attempt-1',
  status: 'pending',
  nextAction: 'wait_payment',
  qrPayload: 'catalog-qr-payload',
  expiresAt: null,
  simulated: false,
  latePaymentPossible: false,
  ...overrides,
});

export const catalogSale = (overrides: Partial<SaleSummary> = {}): SaleSummary => ({
  id: 'sale-1',
  reference: 'K7Q2M9X4TB',
  amountCents: 30010,
  concept: 'Pedido de pan',
  status: 'open',
  beneficiaryName: 'Panadería Aurora SA de CV',
  maskedAccount: '**************4821',
  covered: false,
  confirmedAmountCents: 0,
  latestAttempt: catalogAttempt(),
  attemptCount: 1,
  transfers: [],
  exceptions: [],
  ...overrides,
});

export const catalogRow = (overrides: Partial<SaleRow> = {}): SaleRow => ({
  id: 'sale-1',
  reference: 'K7Q2M9X4TB',
  amountCents: 30010,
  concept: 'Pedido de pan',
  status: 'open',
  createdAt: '2026-12-08T18:03:00Z',
  ...overrides,
});

export const LONGEST_AMOUNT_CENTS = 100_000_000;
export const LONGEST_CONCEPT = 'Pastel de tres leches grande';
