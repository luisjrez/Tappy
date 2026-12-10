import type { Transfer } from '@/api/sales';

import { expiryNotice, receivedDetails } from './charge-details';

const transfer = (overrides: Partial<Transfer> = {}): Transfer => ({
  amountCents: 30000,
  occurredAt: '2026-11-09T16:46:00Z',
  datedBy: 'payment',
  receivedAt: '2026-11-09T16:46:30Z',
  providerTransactionId: 'CD2026110910461',
  ...overrides,
});

const sale = { reference: 'TP4821', concept: 'Pedido de pan' };

const TODAY = '2026-12-10';

describe('expiryNotice', () => {
  const now = new Date('2026-12-08T16:42:00Z');

  it('says how many whole minutes are left and the local time it expires', () => {
    const notice = expiryNotice('2026-12-08T16:57:00Z', now);
    expect(notice?.remaining).toBe('Vence en 15 min');
    expect(notice?.time).toMatch(/^10:57/);
  });

  it('rounds a partial minute up and never shows zero minutes', () => {
    expect(expiryNotice('2026-12-08T16:43:30Z', now)?.remaining).toBe('Vence en 2 min');
    expect(expiryNotice('2026-12-08T16:42:20Z', now)?.remaining).toBe('Vence en menos de 1 min');
  });

  it('does not say an expired QR is about to expire', () => {
    expect(expiryNotice('2026-12-08T16:42:00Z', now)?.remaining).toBe('Ya venció');
    expect(expiryNotice('2026-12-08T16:41:00Z', now)?.remaining).toBe('Ya venció');
  });

  it('has nothing to say without an expiry', () => {
    expect(expiryNotice(null, now)).toBeNull();
  });
});

describe('receivedDetails', () => {
  it('keeps a Pen-length tracking key in its half cell and widens a longer one', () => {
    const short = receivedDetails({ ...sale, transfers: [transfer()] }, TODAY);
    const long = receivedDetails(
      { ...sale, transfers: [transfer({ providerTransactionId: 'MBAN01002612090000123456789' })] },
      TODAY,
    );
    expect(short.filter((item) => item.wide)).toEqual([]);
    expect(long.filter((item) => item.wide).map((item) => item.label)).toEqual([
      'Clave de rastreo',
    ]);
  });

  it('says today before the date of a payment made today', () => {
    const details = receivedDetails({ ...sale, transfers: [transfer()] }, '2026-11-09');
    expect(details[0].value).toBe('Hoy, 9 nov 2026');
  });

  it('lists date, time, method, concept, reference and the bank tracking key', () => {
    const details = receivedDetails({ ...sale, transfers: [transfer()] }, TODAY);
    expect(details.map((item) => item.label)).toEqual([
      'Fecha',
      'Hora',
      'Método',
      'Concepto',
      'Referencia',
      'Clave de rastreo',
    ]);
    expect(details[0].value).toBe('9 nov 2026');
    expect(details[1].value).toMatch(/^10:46/);
    expect(details.slice(2).map((item) => item.value)).toEqual([
      'QR CoDi',
      'Pedido de pan',
      'TP4821',
      'CD2026110910461',
    ]);
  });

  it('dates the payment by the latest transfer and falls back to its reception time', () => {
    const details = receivedDetails(
      {
        ...sale,
        transfers: [transfer(), transfer({ occurredAt: null, receivedAt: '2026-11-10T05:30:00Z' })],
      },
      TODAY,
    );
    expect(details[0].value).toBe('9 nov 2026');
    expect(details[1].value).toMatch(/^11:30/);
  });

  it('leaves out what it does not know', () => {
    const details = receivedDetails(
      {
        reference: 'TP4821',
        concept: null,
        transfers: [transfer({ providerTransactionId: null })],
      },
      TODAY,
    );
    expect(details.map((item) => item.label)).toEqual(['Fecha', 'Hora', 'Método', 'Referencia']);
    expect(
      receivedDetails({ reference: 'TP4821', concept: null, transfers: [] }, TODAY).map(
        (item) => item.label,
      ),
    ).toEqual(['Método', 'Referencia']);
  });
});
