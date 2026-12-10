import { formatMXN, parseAmountInput, SALE_MAX_AMOUNT_CENTS } from './money';

export type AmountKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '.' | 'delete';

const MAX_WHOLE_DIGITS = 7;
const MAX_DECIMALS = 2;

const appendDigit = (amount: string, digit: string): string => {
  if (amount === '0') {
    return digit;
  }
  const [whole, decimals] = amount.split('.');
  if (decimals === undefined) {
    return whole.length >= MAX_WHOLE_DIGITS ? amount : amount + digit;
  }
  return decimals.length >= MAX_DECIMALS ? amount : amount + digit;
};

const appendPoint = (amount: string): string => {
  if (amount.includes('.')) {
    return amount;
  }
  return amount === '' ? '0.' : `${amount}.`;
};

export const pressAmountKey = (amount: string, key: string): string => {
  if (key === 'delete') {
    return amount.slice(0, -1);
  }
  if (key === '.') {
    return appendPoint(amount);
  }
  return /^\d$/.test(key) ? appendDigit(amount, key) : amount;
};

export const amountButtonLabel = (amount: string): string => {
  const parsed = parseAmountInput(amount, SALE_MAX_AMOUNT_CENTS);
  if (!parsed.ok) {
    return 'Cobrar';
  }
  const formatted = formatMXN(parsed.cents);
  return parsed.cents % 100 === 0
    ? `Cobrar ${formatted.replace(/\.00$/, '')}`
    : `Cobrar ${formatted}`;
};
