import { formatMXN, parseAmountInput } from './money';

describe('parseAmountInput', () => {
  it.each([
    ['300', 30000],
    ['300.5', 30050],
    ['0.01', 1],
    ['1,250.75', 125075],
  ])('turns %s into %i centavos', (input, cents) => {
    expect(parseAmountInput(input, 1_000_000)).toEqual({ ok: true, cents });
  });

  it.each(['', 'abc', '1.234', '12.3.4', '-5'])('rejects malformed input %p', (input) => {
    expect(parseAmountInput(input, 1_000_000)).toEqual({ ok: false, reason: 'invalid' });
  });

  it('rejects zero and amounts over the configured maximum', () => {
    expect(parseAmountInput('0', 1_000_000)).toEqual({ ok: false, reason: 'below_minimum' });
    expect(parseAmountInput('10000.01', 1_000_000)).toEqual({ ok: false, reason: 'above_maximum' });
    expect(parseAmountInput('10000', 1_000_000)).toEqual({ ok: true, cents: 1_000_000 });
  });
});

describe('formatMXN', () => {
  it('formats integer centavos as Mexican pesos', () => {
    expect(formatMXN(30000)).toBe('$300.00');
    expect(formatMXN(125075)).toBe('$1,250.75');
    expect(formatMXN(1)).toBe('$0.01');
  });
});
