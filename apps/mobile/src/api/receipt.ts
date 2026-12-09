import { isDateBasis, type Receipt } from '@/domain/receipt';
import {
  booleanField,
  isRecord,
  nullableStringField,
  numberField,
  stringField,
} from '@/lib/guards';

import { type ApiFailure, requestJson } from './http';

export type ReceiptResult =
  { ok: true; receipt: Receipt } | ApiFailure | { ok: false; kind: 'malformed' };

const parseReceipt = (value: unknown): Receipt | null => {
  const saleReference = stringField(value, 'sale_reference');
  const merchantName = stringField(value, 'merchant_name');
  const beneficiaryName = stringField(value, 'beneficiary_name');
  const maskedAccount = stringField(value, 'masked_account');
  const amountCents = numberField(value, 'amount_cents');
  const concept = nullableStringField(value, 'concept');
  const paidAt = nullableStringField(value, 'paid_at');
  const receivedAt = stringField(value, 'received_at');
  const datedBy = isRecord(value) && isDateBasis(value.dated_by) ? value.dated_by : undefined;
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
  const bankDated = datedBy === 'bank' && paidAt !== null;
  return {
    saleReference,
    merchantName,
    beneficiaryName,
    maskedAccount,
    amountCents,
    concept,
    datedAt: bankDated ? paidAt : receivedAt,
    datedBy: bankDated ? 'bank' : 'reception',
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
