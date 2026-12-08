import { toReceivedSummary } from './summary-view';

describe('toReceivedSummary', () => {
  it('reports received money, not profit, and keeps review apart', () => {
    expect(
      toReceivedSummary({
        received_amount_cents: 648000,
        currency: 'MXN',
        transfer_count: 42,
        covered_sale_count: 40,
        review_sale_count: 2,
        open_exception_count: 1,
      }),
    ).toEqual({
      title: 'Recibido',
      amount: '$6,480.00',
      transfers: '42 transferencias',
      coveredSales: '40 ventas cubiertas',
      attention: '2 ventas en revisión · 1 incidencia abierta',
    });
  });

  it('uses singular forms and omits attention when nothing needs review', () => {
    expect(
      toReceivedSummary({
        received_amount_cents: 30000,
        currency: 'MXN',
        transfer_count: 1,
        covered_sale_count: 1,
        review_sale_count: 0,
        open_exception_count: 0,
      }),
    ).toEqual({
      title: 'Recibido',
      amount: '$300.00',
      transfers: '1 transferencia',
      coveredSales: '1 venta cubierta',
      attention: null,
    });
  });
});
