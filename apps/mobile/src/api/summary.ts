import type { PeriodKind } from '@/domain/calendar-date';
import type { SummaryCounts } from '@/domain/summary-view';
import { isRecord, numberField, stringField } from '@/lib/guards';

import { type ApiFailure, requestJson } from './http';

export type DayTotal = { date: string; receivedCents: number; transferCount: number };

export type PeriodSummary = {
  period: PeriodKind;
  start: string;
  end: string;
  timezone: string;
  counts: SummaryCounts;
  receptionDatedTransfers: number;
  days: DayTotal[];
};

export type SummaryQuery = { merchantId: string; period: PeriodKind; date: string | null };

export type SummaryResult =
  { ok: true; summary: PeriodSummary } | ApiFailure | { ok: false; kind: 'malformed' };

const periodKinds = new Map<string, PeriodKind>([
  ['day', 'day'],
  ['week', 'week'],
  ['month', 'month'],
]);

const parseDay = (value: unknown): DayTotal | null => {
  const date = stringField(value, 'date');
  const receivedCents = numberField(value, 'received_amount_cents');
  const transferCount = numberField(value, 'transfer_count');
  if (!date || receivedCents === undefined || transferCount === undefined) {
    return null;
  }
  return { date, receivedCents, transferCount };
};

const parseCounts = (value: unknown): SummaryCounts | null => {
  const received = numberField(value, 'received_amount_cents');
  const transfers = numberField(value, 'transfer_count');
  const covered = numberField(value, 'covered_sale_count');
  const reviews = numberField(value, 'review_sale_count');
  const exceptions = numberField(value, 'open_exception_count');
  if (
    stringField(value, 'currency') !== 'MXN' ||
    received === undefined ||
    transfers === undefined ||
    covered === undefined ||
    reviews === undefined ||
    exceptions === undefined
  ) {
    return null;
  }
  return {
    received_amount_cents: received,
    currency: 'MXN',
    transfer_count: transfers,
    covered_sale_count: covered,
    review_sale_count: reviews,
    open_exception_count: exceptions,
  };
};

const parseSummary = (value: unknown): PeriodSummary | null => {
  const period = periodKinds.get(stringField(value, 'period') ?? '');
  const start = stringField(value, 'start');
  const end = stringField(value, 'end');
  const timezone = stringField(value, 'timezone');
  const receptionDated = numberField(value, 'reception_dated_transfer_count');
  const counts = parseCounts(value);
  const rawDays = isRecord(value) ? value.days : undefined;
  if (
    !period ||
    !start ||
    !end ||
    !timezone ||
    receptionDated === undefined ||
    counts === null ||
    !Array.isArray(rawDays)
  ) {
    return null;
  }
  const days = rawDays.map(parseDay);
  if (!days.every((day): day is DayTotal => day !== null)) {
    return null;
  }
  return { period, start, end, timezone, counts, receptionDatedTransfers: receptionDated, days };
};

export const readPeriodSummary = async (
  apiUrl: string,
  accessToken: string,
  query: SummaryQuery,
): Promise<SummaryResult> => {
  const params = new URLSearchParams({ period: query.period });
  if (query.date !== null) {
    params.set('date', query.date);
  }
  const result = await requestJson(apiUrl, {
    method: 'GET',
    path: `/merchants/${encodeURIComponent(query.merchantId)}/summary?${params.toString()}`,
    accessToken,
  });
  if (!result.ok) {
    return result;
  }
  const summary = parseSummary(result.data);
  return summary ? { ok: true, summary } : { ok: false, kind: 'malformed' };
};
