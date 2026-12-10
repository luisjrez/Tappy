import { amountButtonLabel, pressAmountKey } from './amount-keypad';

const typeKeys = (keys: string[]) => keys.reduce(pressAmountKey, '');

describe('amount keypad', () => {
  it('appends digits and one decimal point', () => {
    expect(typeKeys(['3', '0', '0', '.', '1', '0'])).toBe('300.10');
  });

  it('ignores a third decimal and a second point', () => {
    expect(typeKeys(['1', '.', '2', '3', '4', '.'])).toBe('1.23');
  });

  it('replaces a leading zero and starts a lone point with zero', () => {
    expect(typeKeys(['0', '0', '5'])).toBe('5');
    expect(typeKeys(['.', '5'])).toBe('0.5');
  });

  it('deletes the last character and stays empty when nothing is left', () => {
    expect(typeKeys(['4', '5', 'delete'])).toBe('4');
    expect(typeKeys(['delete'])).toBe('');
  });

  it('stops growing past seven whole digits', () => {
    expect(typeKeys(['1', '2', '3', '4', '5', '6', '7', '8'])).toBe('1234567');
  });

  it('names the charge on the button without empty centavos', () => {
    expect(amountButtonLabel('')).toBe('Cobrar');
    expect(amountButtonLabel('300')).toBe('Cobrar $300');
    expect(amountButtonLabel('1250.5')).toBe('Cobrar $1,250.50');
    expect(amountButtonLabel('abc')).toBe('Cobrar');
  });
});
