export type DateBasis = 'bank' | 'reception';

export type Receipt = {
  saleReference: string;
  merchantName: string;
  beneficiaryName: string;
  maskedAccount: string;
  amountCents: number;
  concept: string | null;
  datedAt: string;
  datedBy: DateBasis;
  simulated: boolean;
  underReview: boolean;
};

export const isDateBasis = (value: unknown): value is DateBasis =>
  value === 'bank' || value === 'reception';
