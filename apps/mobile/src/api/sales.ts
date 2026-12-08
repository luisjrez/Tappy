import type { SaleRequestBody } from '@/charge/pending-sale';
import { booleanField, isRecord, numberField, stringField } from '@/lib/guards';

import { type Attempt, parseAttempt } from './attempts';

import { type ApiFailure, requestJson } from './http';

export type SaleSummary = {
  id: string;
  reference: string;
  amountCents: number;
  concept: string | null;
  status: string;
  beneficiaryName: string;
  maskedAccount: string;
  covered: boolean;
  confirmedAmountCents: number;
  latestAttempt: Attempt | null;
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
  const covered = booleanField(value, 'covered') ?? false;
  const confirmedAmountCents = numberField(value, 'confirmed_amount_cents') ?? 0;
  const rawAttempts = isRecord(value) ? value.attempts : undefined;
  const attempts = Array.isArray(rawAttempts) ? rawAttempts.map(parseAttempt) : [];
  if (attempts.some((attempt) => attempt === null)) {
    return null;
  }
  const latestAttempt = attempts.at(-1) ?? null;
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
  return {
    id,
    reference,
    amountCents,
    concept,
    status,
    beneficiaryName,
    maskedAccount,
    covered,
    confirmedAmountCents,
    latestAttempt,
  };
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
