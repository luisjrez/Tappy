import { type PeriodKind, shiftDate } from '@/domain/calendar-date';

export type PeriodCursor = { period: PeriodKind; date: string | null; stepsBack: number };

export const currentPeriod = (period: PeriodKind): PeriodCursor => ({
  period,
  date: null,
  stepsBack: 0,
});

export const previousPeriod = (cursor: PeriodCursor, start: string): PeriodCursor => ({
  period: cursor.period,
  date: shiftDate(start, -1),
  stepsBack: cursor.stepsBack + 1,
});

export const nextPeriod = (cursor: PeriodCursor, end: string): PeriodCursor =>
  cursor.stepsBack <= 1
    ? currentPeriod(cursor.period)
    : { period: cursor.period, date: shiftDate(end, 1), stepsBack: cursor.stepsBack - 1 };
