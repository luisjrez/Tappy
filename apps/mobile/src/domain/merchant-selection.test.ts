import { selectMerchant } from './merchant-selection';

const panaderia = { id: 'm-1', name: 'Panadería Aurora' };
const cafe = { id: 'm-2', name: 'Café Centro' };

describe('selectMerchant', () => {
  it('explains that there is nothing to charge for without merchants', () => {
    expect(selectMerchant([], null)).toEqual({ kind: 'none' });
  });

  it('identifies the only merchant without asking', () => {
    expect(selectMerchant([panaderia], null)).toEqual({ kind: 'selected', merchant: panaderia });
  });

  it('asks to choose explicitly between several merchants', () => {
    expect(selectMerchant([panaderia, cafe], null)).toEqual({
      kind: 'choose',
      merchants: [panaderia, cafe],
    });
  });

  it('keeps an explicit choice while the merchant is still authorized', () => {
    expect(selectMerchant([panaderia, cafe], 'm-2')).toEqual({ kind: 'selected', merchant: cafe });
  });

  it('drops a choice whose access was removed instead of keeping stale data', () => {
    expect(selectMerchant([panaderia, cafe], 'm-9')).toEqual({
      kind: 'choose',
      merchants: [panaderia, cafe],
    });
    expect(selectMerchant([panaderia], 'm-9')).toEqual({ kind: 'selected', merchant: panaderia });
  });

  it('lets the operator change merchant explicitly when there are several', () => {
    expect(selectMerchant([panaderia, cafe], 'm-2', true)).toEqual({
      kind: 'choose',
      merchants: [panaderia, cafe],
    });
    expect(selectMerchant([panaderia], 'm-1', true)).toEqual({
      kind: 'selected',
      merchant: panaderia,
    });
  });
});
