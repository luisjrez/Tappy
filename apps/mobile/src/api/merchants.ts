import type { Merchant } from '@/domain/merchant-selection';
import type { Receiver, ReceiverLookup } from '@/domain/receiver-status';
import { booleanField, isRecord, stringField } from '@/lib/guards';

import { type ApiFailure, requestJson } from './http';

type Malformed = { ok: false; kind: 'malformed' };

export type MerchantsResult = { ok: true; merchants: Merchant[] } | ApiFailure | Malformed;

export type ReceiverResult = { ok: true; lookup: ReceiverLookup } | ApiFailure | Malformed;

const malformed: Malformed = { ok: false, kind: 'malformed' };

const parseMerchant = (value: unknown): Merchant | null => {
  const id = stringField(value, 'id');
  const name = stringField(value, 'name');
  return id && name ? { id, name } : null;
};

const parseReceiver = (value: unknown): Receiver | null => {
  const beneficiaryName = stringField(value, 'beneficiary_name');
  const maskedAccount = stringField(value, 'masked_account');
  const enabled = booleanField(value, 'enabled');
  const canIssue = booleanField(value, 'can_issue');
  const reason = isRecord(value) ? value.blocked_reason : undefined;
  if (
    !beneficiaryName ||
    !maskedAccount ||
    enabled === undefined ||
    canIssue === undefined ||
    (reason !== null && typeof reason !== 'string')
  ) {
    return null;
  }
  return { beneficiaryName, maskedAccount, enabled, canIssue, blockedReason: reason };
};

const merchantPath = (merchantId: string): string => `/merchants/${encodeURIComponent(merchantId)}`;

export const listMerchants = async (
  apiUrl: string,
  accessToken: string,
): Promise<MerchantsResult> => {
  const result = await requestJson(apiUrl, { method: 'GET', path: '/merchants', accessToken });
  if (!result.ok) {
    return result;
  }
  if (!Array.isArray(result.data)) {
    return malformed;
  }
  const merchants = result.data.map(parseMerchant);
  return merchants.every((merchant): merchant is Merchant => merchant !== null)
    ? { ok: true, merchants }
    : malformed;
};

export const readReceiver = async (
  apiUrl: string,
  merchantId: string,
  accessToken: string,
): Promise<ReceiverResult> => {
  const result = await requestJson(apiUrl, {
    method: 'GET',
    path: `${merchantPath(merchantId)}/receiver`,
    accessToken,
  });
  if (result.ok) {
    const receiver = parseReceiver(result.data);
    return receiver === null ? malformed : { ok: true, lookup: { kind: 'configured', receiver } };
  }
  if (result.kind !== 'not_found') {
    return result;
  }
  const merchant = await requestJson(apiUrl, {
    method: 'GET',
    path: merchantPath(merchantId),
    accessToken,
  });
  return merchant.ok ? { ok: true, lookup: { kind: 'missing' } } : merchant;
};
