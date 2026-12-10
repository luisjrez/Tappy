export const businessTimeZone = 'America/Mexico_City';

export type PeriodKind = 'day' | 'week' | 'month';

const DAY_MS = 86_400_000;

const toUtc = (isoDate: string): Date => new Date(`${isoDate}T00:00:00Z`);

const format = (isoDate: string, options: Intl.DateTimeFormatOptions): string =>
  new Intl.DateTimeFormat('es-MX', { ...options, timeZone: 'UTC' }).format(toUtc(isoDate));

export const shiftDate = (isoDate: string, days: number): string =>
  new Date(toUtc(isoDate).getTime() + days * DAY_MS).toISOString().slice(0, 10);

export const todayLabel = (isoDate: string): string =>
  `hoy, ${format(isoDate, { day: 'numeric', month: 'short' }).replace('.', '')}`;

export const periodLabel = (period: PeriodKind, start: string, end: string): string => {
  switch (period) {
    case 'day':
      return format(start, { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');
    case 'month':
      return format(start, { month: 'long', year: 'numeric' });
    case 'week': {
      const sameMonth = start.slice(0, 7) === end.slice(0, 7);
      const from = sameMonth
        ? format(start, { day: 'numeric' })
        : format(start, { day: 'numeric', month: 'long' });
      return `Del ${from} al ${format(end, { day: 'numeric', month: 'long' })}`;
    }
  }
};
