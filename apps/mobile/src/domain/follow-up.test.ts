import { type ChargeFollowState, followUpInterval } from './follow-up';

const following: ChargeFollowState[] = ['preparing', 'waiting_payment', 'verifying', 'refreshing'];
const settled: ChargeFollowState[] = [
  'received',
  'under_review',
  'retry_available',
  'unknown',
  'no_attempt',
];

describe('followUpInterval', () => {
  it.each(following)('keeps following a charge that is %s', (kind) => {
    expect(followUpInterval(kind, null)).toBe(3000);
  });

  it.each(settled)('stops following a charge that is %s', (kind) => {
    expect(followUpInterval(kind, null)).toBe(false);
  });

  it('waits as long as the server asks after a quota answer', () => {
    expect(followUpInterval('waiting_payment', 30)).toBe(30_000);
    expect(followUpInterval('received', 30)).toBe(false);
  });
});
