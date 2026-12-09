import type { Receipt } from './receipt';
import { receiptMessage } from './receipt-message';

const receipt = (overrides: Partial<Receipt> = {}): Receipt => ({
  saleReference: 'K7Q2M9X4TB',
  merchantName: 'Panadería Aurora Demo',
  beneficiaryName: 'Panadería Aurora SA de CV',
  maskedAccount: '**************4821',
  amountCents: 30010,
  concept: 'Pedido de pan',
  datedAt: '2026-11-18T11:06:40Z',
  datedBy: 'bank',
  simulated: false,
  underReview: false,
  ...overrides,
});

describe('receiptMessage', () => {
  it('names reference, amount, date and the last account digits, and says it is not a tax receipt', () => {
    expect(receiptMessage(receipt())).toBe(
      [
        'Comprobante de recepción · Panadería Aurora Demo',
        'Referencia: K7Q2M9X4TB',
        'Monto recibido: $300.10',
        'Concepto: Pedido de pan',
        'Fecha del banco: 18 de noviembre de 2026, 5:06 a.m.',
        'Cuenta: Panadería Aurora SA de CV · ···· 4821',
        'No es un comprobante fiscal.',
      ].join('\n'),
    );
  });

  it('never includes the full account mask', () => {
    expect(receiptMessage(receipt())).not.toContain('*');
  });

  it('omits an empty concept and labels a reception date', () => {
    const message = receiptMessage(receipt({ concept: null, datedBy: 'reception' }));

    expect(message).not.toContain('Concepto');
    expect(message).toContain('Fecha de recepción: 18 de noviembre de 2026, 5:06 a.m.');
  });

  it('opens a sale under review with the review warning instead of a reception heading', () => {
    const lines = receiptMessage(receipt({ underReview: true })).split('\n');

    expect(lines.slice(0, 2)).toEqual([
      'Cobro en revisión · Panadería Aurora Demo',
      'En revisión: este cobro tiene una incidencia abierta y aún no debe tratarse como recibido.',
    ]);
    expect(lines).not.toContain('Comprobante de recepción · Panadería Aurora Demo');
  });

  it('keeps the simulation warning visible', () => {
    expect(receiptMessage(receipt({ simulated: true }))).toContain(
      'Simulado: no corresponde a dinero real.',
    );
  });
});
