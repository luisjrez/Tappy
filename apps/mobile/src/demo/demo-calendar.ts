import { type PeriodKind, shiftDate } from '@/domain/calendar-date';

const dayFormatter = new Intl.DateTimeFormat('en-CA', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: 'America/Mexico_City',
});

export const calendarDay = (moment: Date): string => dayFormatter.format(moment);

const weekdayIndex = (isoDate: string): number =>
  (new Date(`${isoDate}T00:00:00Z`).getUTCDay() + 6) % 7;

const daysBetween = (start: string, end: string): string[] => {
  const days = [start];
  while (days[days.length - 1] !== end) {
    days.push(shiftDate(days[days.length - 1], 1));
  }
  return days;
};

const lastDayOfMonth = (isoDate: string): string => {
  const [year, month] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
};

export const periodDays = (period: PeriodKind, anchor: string): string[] => {
  switch (period) {
    case 'day':
      return [anchor];
    case 'week': {
      const monday = shiftDate(anchor, -weekdayIndex(anchor));
      return daysBetween(monday, shiftDate(monday, 6));
    }
    case 'month':
      return daysBetween(`${anchor.slice(0, 7)}-01`, lastDayOfMonth(anchor));
  }
};
