import type { SaleSummary } from '@/api/sales';

import { chargeStateOf } from './charge-state';

const base: SaleSummary = {
  id: 'sale-1',
  reference: 'K7Q2M9X4TB',
  amountCents: 30010,
  concept: null,
  status: 'open',
  beneficiaryName: 'Panadería Aurora SA de CV',
  maskedAccount: '**************4821',
  covered: false,
  confirmedAmountCents: 0,
  latestAttempt: null,
  attemptCount: 0,
  transfers: [],
  exceptions: [],
};

const attempt = (nextAction: string) => ({
  id: 'attempt-1',
  status: 'pending',
  nextAction,
  qrPayload: null,
  expiresAt: null,
  simulated: true,
  latePaymentPossible: false,
});

describe('chargeStateOf', () => {
  it('asks for a QR on an open sale without attempts', () => {
    expect(chargeStateOf(base)).toBe('no_attempt');
  });

  it('follows the next action of the latest attempt', () => {
    expect(chargeStateOf({ ...base, latestAttempt: attempt('show_qr') })).toBe('waiting_payment');
  });

  it('reports received only for a paid sale', () => {
    expect(chargeStateOf({ ...base, status: 'paid', latestAttempt: attempt('none') })).toBe(
      'received',
    );
    expect(chargeStateOf({ ...base, status: 'paid' })).toBe('received');
  });
});
