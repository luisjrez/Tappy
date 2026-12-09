export const SALE_MAX_AMOUNT_CENTS = 100_000_000;

export type AmountResult =
  | { ok: true; cents: number }
  | { ok: false; reason: 'invalid' | 'below_minimum' | 'above_maximum' };

const amountPattern = /^\d{1,3}(,\d{3})*(\.\d{1,2})?$|^\d+(\.\d{1,2})?$/;

export const parseAmountInput = (input: string, maxCents: number): AmountResult => {
  const trimmed = input.trim();
  if (!amountPattern.test(trimmed)) {
    return { ok: false, reason: 'invalid' };
  }
  const [pesos, fraction = ''] = trimmed.replaceAll(',', '').split('.');
  const cents = Number(pesos) * 100 + Number(fraction.padEnd(2, '0'));
  if (cents < 1) {
    return { ok: false, reason: 'below_minimum' };
  }
  if (cents > maxCents) {
    return { ok: false, reason: 'above_maximum' };
  }
  return { ok: true, cents };
};

const pesoFormatter = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
  minimumFractionDigits: 2,
});

export const formatMXN = (cents: number): string => pesoFormatter.format(cents / 100);

const integerFormatter = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 });

const unit = (value: number, singular: string, plural: string): string =>
  `${integerFormatter.format(value)} ${value === 1 ? singular : plural}`;

export const spokenMXN = (cents: number): string => {
  const pesos = Math.floor(cents / 100);
  const centavos = cents % 100;
  const pesosText = unit(pesos, 'peso', 'pesos');
  return centavos === 0 ? pesosText : `${pesosText} con ${unit(centavos, 'centavo', 'centavos')}`;
};
