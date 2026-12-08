import type { SaleSummary } from '@/api/sales';
import { toChargeView } from '@/domain/attempt-view';
import type { ChargeFollowState } from '@/domain/follow-up';

export const chargeStateOf = (sale: SaleSummary): ChargeFollowState => {
  if (sale.latestAttempt === null) {
    return sale.status === 'open'
      ? 'no_attempt'
      : toChargeView({ saleStatus: sale.status, nextAction: 'none' }).kind;
  }
  return toChargeView({ saleStatus: sale.status, nextAction: sale.latestAttempt.nextAction }).kind;
};
