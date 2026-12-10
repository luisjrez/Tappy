import { calendarDay, periodDays } from './demo-calendar';

describe('demo calendar', () => {
  it('reads the calendar day in Mexico City', () => {
    expect(calendarDay(new Date('2026-12-09T05:30:00Z'))).toBe('2026-12-08');
  });

  it('spans a week from Monday to Sunday', () => {
    expect(periodDays('week', '2026-12-09')).toEqual([
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
      '2026-12-13',
    ]);
  });

  it('spans a whole month, including a leap February', () => {
    expect(periodDays('month', '2028-02-10')).toHaveLength(29);
    expect(periodDays('month', '2026-12-31')[0]).toBe('2026-12-01');
  });
});
