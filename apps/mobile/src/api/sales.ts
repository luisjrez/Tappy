import type { SaleRequestBody } from '@/charge/pending-sale';
import { isRecord, numberField, stringField } from '@/lib/guards';

import { type ApiFailure, requestJson } from './http';

export type SaleSummary = {
  id: string;
  reference: string;
  amountCents: number;
  concept: string | null;
  status: string;
  beneficiaryName: string;
  maskedAccount: string;
};

type Malformed = { ok: false; kind: 'malformed' };

export type CreateSaleResult =
  { ok: true; replayed: boolean; sale: SaleSummary } | ApiFailure | Malformed;

export const parseSaleSummary = (value: unknown): SaleSummary | null => {
  const id = stringField(value, 'id');
  const reference = stringField(value, 'reference');
  const amountCents = numberField(value, 'amount_cents');
  const status = stringField(value, 'status');
  const beneficiaryName = stringField(value, 'beneficiary_name');
  const maskedAccount = stringField(value, 'masked_account');
  const concept = isRecord(value) ? value.concept : undefined;
  if (
    !id ||
    !reference ||
    amountCents === undefined ||
    !status ||
    !beneficiaryName ||
    !maskedAccount ||
    (concept !== null && typeof concept !== 'string')
  ) {
    return null;
  }
  return { id, reference, amountCents, concept, status, beneficiaryName, maskedAccount };
};

export const createSale = async (
  apiUrl: string,
  accessToken: string,
  body: SaleRequestBody,
  idempotencyKey: string,
): Promise<CreateSaleResult> => {
  const result = await requestJson(apiUrl, {
    method: 'POST',
    path: '/sales',
    body,
    accessToken,
    idempotencyKey,
  });
  if (!result.ok) {
    return result;
  }
  const sale = parseSaleSummary(result.data);
  return sale === null
    ? { ok: false, kind: 'malformed' }
    : { ok: true, replayed: result.status === 200, sale };
};

export type SaleResult = { ok: true; sale: SaleSummary } | ApiFailure | Malformed;

export const readSale = async (
  apiUrl: string,
  accessToken: string,
  saleId: string,
): Promise<SaleResult> => {
  const result = await requestJson(apiUrl, {
    method: 'GET',
    path: `/sales/${encodeURIComponent(saleId)}`,
    accessToken,
  });
  if (!result.ok) {
    return result;
  }
  const sale = parseSaleSummary(result.data);
  return sale === null ? { ok: false, kind: 'malformed' } : { ok: true, sale };
};
