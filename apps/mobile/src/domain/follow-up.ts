import type { ChargeViewKind } from './attempt-view';

export type ChargeFollowState = ChargeViewKind | 'no_attempt';

const FOLLOW_UP_MS = 3000;

const following: readonly ChargeFollowState[] = [
  'preparing',
  'waiting_payment',
  'verifying',
  'refreshing',
];

export const followUpInterval = (
  state: ChargeFollowState,
  retryAfterSeconds: number | null,
): number | false => {
  if (!following.includes(state)) {
    return false;
  }
  return retryAfterSeconds === null ? FOLLOW_UP_MS : retryAfterSeconds * 1000;
};
