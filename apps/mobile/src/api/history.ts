import { isRecord, numberField, stringField } from '@/lib/guards';

import { type ApiFailure, requestJson } from './http';

export type SaleRow = {
  id: string;
  reference: string;
  amountCents: number;
  concept: string | null;
  status: string;
  createdAt: string;
};

export type HistoryPage = { items: SaleRow[]; nextCursor: string | null };

export type HistoryResult =
  { ok: true; page: HistoryPage } | ApiFailure | { ok: false; kind: 'malformed' };

export type HistoryQuery = {
  merchantId: string;
  status: string | null;
  cursor: string | null;
  limit?: number;
};

const parseRow = (value: unknown): SaleRow | null => {
  const id = stringField(value, 'id');
  const reference = stringField(value, 'reference');
  const amountCents = numberField(value, 'amount_cents');
  const status = stringField(value, 'status');
  const createdAt = stringField(value, 'created_at');
  const concept = isRecord(value) ? value.concept : undefined;
  if (!id || !reference || amountCents === undefined || !status || !createdAt) {
    return null;
  }
  if (concept !== null && typeof concept !== 'string') {
    return null;
  }
  return { id, reference, amountCents, concept, status, createdAt };
};

const HISTORY_PAGE_SIZE = 20;

export const listSales = async (
  apiUrl: string,
  accessToken: string,
  query: HistoryQuery,
): Promise<HistoryResult> => {
  const params = new URLSearchParams({
    merchant_id: query.merchantId,
    limit: String(query.limit ?? HISTORY_PAGE_SIZE),
  });
  if (query.status !== null) {
    params.set('status', query.status);
  }
  if (query.cursor !== null) {
    params.set('cursor', query.cursor);
  }
  const result = await requestJson(apiUrl, {
    method: 'GET',
    path: `/sales?${params.toString()}`,
    accessToken,
  });
  if (!result.ok) {
    return result;
  }
  const rawItems = isRecord(result.data) ? result.data.items : undefined;
  const rawCursor = isRecord(result.data) ? result.data.next_cursor : undefined;
  if (!Array.isArray(rawItems) || (rawCursor !== null && typeof rawCursor !== 'string')) {
    return { ok: false, kind: 'malformed' };
  }
  const items = rawItems.map(parseRow);
  if (!items.every((item): item is SaleRow => item !== null)) {
    return { ok: false, kind: 'malformed' };
  }
  return { ok: true, page: { items, nextCursor: rawCursor } };
};
