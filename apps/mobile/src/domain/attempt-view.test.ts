import { toChargeView } from './attempt-view';

describe('toChargeView', () => {
  it('shows the QR only while the backend asks for it', () => {
    expect(toChargeView({ saleStatus: 'open', nextAction: 'show_qr' })).toEqual({
      kind: 'waiting_payment',
      showQr: true,
      canRetry: false,
    });
  });

  it('never offers a new attempt while the outcome is uncertain', () => {
    for (const nextAction of ['wait_for_verification', 'verify_before_retry']) {
      expect(toChargeView({ saleStatus: 'open', nextAction })).toEqual({
        kind: 'verifying',
        showQr: false,
        canRetry: false,
      });
    }
  });

  it('offers charging again only when the backend says new_attempt', () => {
    expect(toChargeView({ saleStatus: 'open', nextAction: 'new_attempt' })).toEqual({
      kind: 'retry_available',
      showQr: false,
      canRetry: true,
    });
  });

  it('shows payment received only for a paid sale', () => {
    expect(toChargeView({ saleStatus: 'paid', nextAction: 'none' }).kind).toBe('received');
    expect(toChargeView({ saleStatus: 'open', nextAction: 'none' }).kind).toBe('unknown');
  });

  it('keeps a sale under review apart from a received payment, even when covered', () => {
    expect(toChargeView({ saleStatus: 'review', nextAction: 'none' })).toEqual({
      kind: 'under_review',
      showQr: false,
      canRetry: false,
    });
  });

  it('treats unknown statuses or actions as unknown and never as paid', () => {
    expect(toChargeView({ saleStatus: 'settled', nextAction: 'none' }).kind).toBe('unknown');
    expect(toChargeView({ saleStatus: 'open', nextAction: 'constructor' }).kind).toBe('unknown');
    expect(toChargeView({ saleStatus: 'open', nextAction: 'celebrate' })).toEqual({
      kind: 'unknown',
      showQr: false,
      canRetry: false,
    });
  });

  it('hides the QR and waits while it is being prepared or withdrawn', () => {
    expect(toChargeView({ saleStatus: 'open', nextAction: 'wait_for_qr' }).kind).toBe('preparing');
    expect(toChargeView({ saleStatus: 'open', nextAction: 'hide_qr' })).toEqual({
      kind: 'refreshing',
      showQr: false,
      canRetry: false,
    });
  });
});
