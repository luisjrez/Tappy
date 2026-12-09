import { booleanField, isRecord, numberField, stringField } from '@/lib/guards';

import { type ApiFailure, requestJson } from './http';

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

export type ReceiptResult =
  { ok: true; receipt: Receipt } | ApiFailure | { ok: false; kind: 'malformed' };

const dateBases = new Map<string, DateBasis>([
  ['bank', 'bank'],
  ['reception', 'reception'],
]);

const optionalText = (value: unknown, key: string): string | null | undefined => {
  if (!isRecord(value) || value[key] === null) {
    return null;
  }
  return stringField(value, key);
};

const parseReceipt = (value: unknown): Receipt | null => {
  const saleReference = stringField(value, 'sale_reference');
  const merchantName = stringField(value, 'merchant_name');
  const beneficiaryName = stringField(value, 'beneficiary_name');
  const maskedAccount = stringField(value, 'masked_account');
  const amountCents = numberField(value, 'amount_cents');
  const concept = optionalText(value, 'concept');
  const paidAt = optionalText(value, 'paid_at');
  const receivedAt = stringField(value, 'received_at');
  const datedBy = dateBases.get(stringField(value, 'dated_by') ?? '');
  const simulated = booleanField(value, 'simulated');
  const underReview = booleanField(value, 'under_review');
  if (
    stringField(value, 'currency') !== 'MXN' ||
    !saleReference ||
    !merchantName ||
    !beneficiaryName ||
    !maskedAccount ||
    amountCents === undefined ||
    concept === undefined ||
    paidAt === undefined ||
    !receivedAt ||
    !datedBy ||
    simulated === undefined ||
    underReview === undefined
  ) {
    return null;
  }
  return {
    saleReference,
    merchantName,
    beneficiaryName,
    maskedAccount,
    amountCents,
    concept,
    datedAt: datedBy === 'bank' && paidAt !== null ? paidAt : receivedAt,
    datedBy,
    simulated,
    underReview,
  };
};

export const readReceipt = async (
  apiUrl: string,
  accessToken: string,
  saleId: string,
): Promise<ReceiptResult> => {
  const result = await requestJson(apiUrl, {
    method: 'GET',
    path: `/sales/${encodeURIComponent(saleId)}/receipt`,
    accessToken,
  });
  if (!result.ok) {
    return result;
  }
  const receipt = parseReceipt(result.data);
  return receipt ? { ok: true, receipt } : { ok: false, kind: 'malformed' };
};
