import type { SaleRequestBody } from '@/charge/pending-sale';
import { booleanField, isRecord, numberField, stringField } from '@/lib/guards';

import { type Attempt, parseAttempt } from './attempts';

import { type ApiFailure, requestJson } from './http';

export type Transfer = {
  amountCents: number;
  occurredAt: string | null;
  datedBy: string;
  receivedAt: string;
  providerTransactionId: string | null;
};

export type SaleException = {
  id: string;
  reason: string;
  expectedAmountCents: number | null;
  receivedAmountCents: number | null;
  createdAt: string;
  resolvedAt: string | null;
};

const nullable = <T>(
  source: unknown,
  key: string,
  guard: (value: unknown) => value is T,
): T | null | undefined => {
  const value = isRecord(source) ? source[key] : undefined;
  if (value === null) {
    return null;
  }
  return guard(value) ? value : undefined;
};

const isString = (value: unknown): value is string => typeof value === 'string';

const isInteger = (value: unknown): value is number => Number.isInteger(value);

const parseTransfer = (value: unknown): Transfer | null => {
  const amountCents = numberField(value, 'amount_cents');
  const occurredAt = nullable(value, 'occurred_at', isString);
  const datedBy = stringField(value, 'dated_by');
  const receivedAt = stringField(value, 'received_at');
  if (amountCents === undefined || occurredAt === undefined || !datedBy || !receivedAt) {
    return null;
  }
  const providerTransactionId = stringField(value, 'provider_transaction_id') ?? null;
  return { amountCents, occurredAt, datedBy, receivedAt, providerTransactionId };
};

const parseException = (value: unknown): SaleException | null => {
  const id = stringField(value, 'id');
  const reason = stringField(value, 'reason');
  const expectedAmountCents = nullable(value, 'expected_amount_cents', isInteger);
  const receivedAmountCents = nullable(value, 'received_amount_cents', isInteger);
  const createdAt = stringField(value, 'created_at');
  const resolvedAt = nullable(value, 'resolved_at', isString);
  if (
    !id ||
    !reason ||
    expectedAmountCents === undefined ||
    receivedAmountCents === undefined ||
    !createdAt ||
    resolvedAt === undefined
  ) {
    return null;
  }
  return { id, reason, expectedAmountCents, receivedAmountCents, createdAt, resolvedAt };
};

const parseList = <T>(
  source: unknown,
  key: string,
  parse: (value: unknown) => T | null,
): T[] | null => {
  const raw = isRecord(source) ? source[key] : undefined;
  if (raw === undefined) {
    return [];
  }
  if (!Array.isArray(raw)) {
    return null;
  }
  const items = raw.map(parse);
  return items.every((item): item is T => item !== null) ? items : null;
};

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
  attemptCount: number;
  transfers: Transfer[];
  exceptions: SaleException[];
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
  const transfers = parseList(value, 'transfers', parseTransfer);
  const exceptions = parseList(value, 'exceptions', parseException);
  if (transfers === null || exceptions === null) {
    return null;
  }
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
    attemptCount: attempts.length,
    transfers,
    exceptions,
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
