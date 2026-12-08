import { type AmountResult, formatMXN, SALE_MAX_AMOUNT_CENTS } from '@/domain/money';

type AmountProblem = Exclude<AmountResult, { ok: true }>['reason'];

const messages: Record<AmountProblem, string> = {
  invalid: 'Escribe el monto con hasta dos decimales, por ejemplo 300.10.',
  below_minimum: 'El monto debe ser mayor a cero.',
  above_maximum: `El monto máximo es ${formatMXN(SALE_MAX_AMOUNT_CENTS)}.`,
};

export const amountFeedback = (reason: AmountProblem): string => messages[reason];
