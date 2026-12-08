export type ChargeViewKind =
  | 'preparing'
  | 'waiting_payment'
  | 'verifying'
  | 'refreshing'
  | 'retry_available'
  | 'received'
  | 'under_review'
  | 'unknown';

export type ChargeView = {
  kind: ChargeViewKind;
  showQr: boolean;
  canRetry: boolean;
};

type ChargeState = {
  saleStatus: string;
  nextAction: string;
};

const view = (kind: ChargeViewKind): ChargeView => ({
  kind,
  showQr: kind === 'waiting_payment',
  canRetry: kind === 'retry_available',
});

const openSaleViews = new Map<string, ChargeViewKind>([
  ['wait_for_qr', 'preparing'],
  ['show_qr', 'waiting_payment'],
  ['wait_for_verification', 'verifying'],
  ['verify_before_retry', 'verifying'],
  ['hide_qr', 'refreshing'],
  ['new_attempt', 'retry_available'],
]);

export const handledNextActions = [...openSaleViews.keys(), 'none'];

export const outOfCoreNextActions = [
  'wait_for_request',
  'wait_for_payment',
  'wait_for_link',
  'share_link',
];

export const saleStatuses = ['open', 'paid', 'review'];

export const toChargeView = ({ saleStatus, nextAction }: ChargeState): ChargeView => {
  if (saleStatus === 'paid') {
    return view('received');
  }
  if (saleStatus === 'review') {
    return view('under_review');
  }
  if (saleStatus === 'open') {
    return view(openSaleViews.get(nextAction) ?? 'unknown');
  }
  return view('unknown');
};
