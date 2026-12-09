import type { ChargeFollowState } from '@/domain/follow-up';

import { chargeAnnouncement } from './charge-announcement';

const states: ChargeFollowState[] = [
  'preparing',
  'waiting_payment',
  'verifying',
  'refreshing',
  'retry_available',
  'received',
  'under_review',
  'unknown',
];

describe('chargeAnnouncement', () => {
  it('says the payment was received only when the bank confirmed it', () => {
    const claiming = states.filter((state) =>
      chargeAnnouncement(state, 30010)?.startsWith('Pago recibido'),
    );

    expect(claiming).toEqual(['received']);
  });

  it('tells the operator not to charge again while the bank is checking or the state is unknown', () => {
    expect(chargeAnnouncement('verifying', 30010)).toMatch(/No cobres de nuevo/);
    expect(chargeAnnouncement('unknown', 30010)).toMatch(/No repitas el cobro/);
  });

  it('stays silent before a QR exists', () => {
    expect(chargeAnnouncement('no_attempt', 30010)).toBeNull();
  });
});
