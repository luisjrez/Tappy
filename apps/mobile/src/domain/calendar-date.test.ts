import { periodLabel, shiftDate } from './calendar-date';

describe('shiftDate', () => {
  it('moves business dates across month and year boundaries without a device time zone', () => {
    expect(shiftDate('2026-12-01', -1)).toBe('2026-11-30');
    expect(shiftDate('2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftDate('2028-02-28', 1)).toBe('2028-02-29');
  });
});

describe('periodLabel', () => {
  it('names a day, a Monday to Sunday week and a calendar month from server dates', () => {
    expect(periodLabel('day', '2026-12-07', '2026-12-07')).toBe('lunes 7 de diciembre');
    expect(periodLabel('week', '2026-12-07', '2026-12-13')).toBe('Del 7 al 13 de diciembre');
    expect(periodLabel('week', '2026-11-30', '2026-12-06')).toBe(
      'Del 30 de noviembre al 6 de diciembre',
    );
    expect(periodLabel('month', '2026-12-01', '2026-12-31')).toBe('diciembre de 2026');
  });
});
