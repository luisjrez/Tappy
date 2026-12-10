import { dayHeading, groupByDay, localDate, monthsOf } from './history-days';

const row = (id: string, createdAt: string) => ({ id, createdAt });

describe('localDate', () => {
  it('reads the calendar day in Mexico City, not in UTC', () => {
    expect(localDate('2026-12-09T05:30:00Z')).toBe('2026-12-08');
    expect(localDate('2026-12-09T06:30:00Z')).toBe('2026-12-09');
  });
});

describe('groupByDay', () => {
  it('keeps the list order and starts a group at each new local day', () => {
    const rows = [
      row('a', '2026-12-09T18:00:00Z'),
      row('b', '2026-12-09T07:00:00Z'),
      row('c', '2026-12-09T05:00:00Z'),
      row('d', '2026-12-07T20:00:00Z'),
    ];
    expect(groupByDay(rows)).toEqual([
      { date: '2026-12-09', rows: [rows[0], rows[1]] },
      { date: '2026-12-08', rows: [rows[2]] },
      { date: '2026-12-07', rows: [rows[3]] },
    ]);
  });

  it('has no groups without rows', () => {
    expect(groupByDay([])).toEqual([]);
  });
});

describe('dayHeading', () => {
  it.each([
    ['2026-12-09', 'Hoy'],
    ['2026-12-08', 'Ayer'],
    ['2026-12-07', 'Lunes 7 de diciembre'],
    ['2025-12-31', 'Miércoles 31 de diciembre de 2025'],
  ])('names %s as %s', (date, heading) => {
    expect(dayHeading(date, '2026-12-09')).toBe(heading);
  });
});

describe('monthsOf', () => {
  it('lists each month once, as its first day', () => {
    expect(monthsOf(['2026-12-09', '2026-12-01', '2026-11-30', '2026-11-02'])).toEqual([
      '2026-12-01',
      '2026-11-01',
    ]);
  });
});
