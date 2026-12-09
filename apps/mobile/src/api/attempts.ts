import { booleanField, nullableStringField, stringField } from '@/lib/guards';

import { type ApiFailure, requestJson } from './http';

export type Attempt = {
  id: string;
  status: string;
  nextAction: string;
  qrPayload: string | null;
  expiresAt: string | null;
  simulated: boolean;
  latePaymentPossible: boolean;
};

type Malformed = { ok: false; kind: 'malformed' };

export type AttemptResult = { ok: true; attempt: Attempt } | ApiFailure | Malformed;

export const parseAttempt = (value: unknown): Attempt | null => {
  const id = stringField(value, 'id');
  const status = stringField(value, 'status');
  const nextAction = stringField(value, 'next_action');
  const qrPayload = nullableStringField(value, 'qr_payload');
  const expiresAt = nullableStringField(value, 'expires_at');
  const simulated = booleanField(value, 'simulated');
  const latePaymentPossible = booleanField(value, 'late_payment_possible');
  if (
    !id ||
    !status ||
    !nextAction ||
    qrPayload === undefined ||
    expiresAt === undefined ||
    simulated === undefined ||
    latePaymentPossible === undefined
  ) {
    return null;
  }
  return { id, status, nextAction, qrPayload, expiresAt, simulated, latePaymentPossible };
};

export const requestQrAttempt = async (
  apiUrl: string,
  accessToken: string,
  saleId: string,
  idempotencyKey: string,
): Promise<AttemptResult> => {
  const result = await requestJson(apiUrl, {
    method: 'POST',
    path: `/sales/${encodeURIComponent(saleId)}/attempts`,
    body: { method: 'qr' },
    accessToken,
    idempotencyKey,
  });
  if (!result.ok) {
    return result;
  }
  const attempt = parseAttempt(result.data);
  return attempt === null ? { ok: false, kind: 'malformed' } : { ok: true, attempt };
};
