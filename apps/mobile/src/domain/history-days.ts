import { businessTimeZone, shiftDate } from './calendar-date';

export type DayGroup<T> = { date: string; rows: T[] };

const businessDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: businessTimeZone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export const localDate = (instant: string): string => businessDay.format(new Date(instant));

export const groupByDay = <T extends { createdAt: string }>(rows: readonly T[]): DayGroup<T>[] =>
  rows.reduce<DayGroup<T>[]>((groups, row) => {
    const date = localDate(row.createdAt);
    const last = groups.at(-1);
    if (last?.date === date) {
      last.rows.push(row);
      return groups;
    }
    return [...groups, { date, rows: [row] }];
  }, []);

const formatDay = (date: string, withYear: boolean): string =>
  new Intl.DateTimeFormat('es-MX', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    ...(withYear ? { year: 'numeric' } : {}),
  })
    .format(new Date(`${date}T00:00:00Z`))
    .replace(',', '');

export const dayHeading = (date: string, today: string): string => {
  if (date === today) {
    return 'Hoy';
  }
  if (date === shiftDate(today, -1)) {
    return 'Ayer';
  }
  const named = formatDay(date, date.slice(0, 4) !== today.slice(0, 4));
  return named.charAt(0).toUpperCase() + named.slice(1);
};

export const monthsOf = (dates: readonly string[]): string[] => [
  ...new Set(dates.map((date) => `${date.slice(0, 7)}-01`)),
];
