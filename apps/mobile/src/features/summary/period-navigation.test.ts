import { currentPeriod, nextPeriod, previousPeriod } from './period-navigation';

describe('period navigation', () => {
  it('asks for the day before the start when going back', () => {
    expect(previousPeriod(currentPeriod('week'), '2026-12-07')).toEqual({
      period: 'week',
      date: '2026-12-06',
      stepsBack: 1,
    });
  });

  it('asks for the day after the end when going forward from an older period', () => {
    expect(nextPeriod({ period: 'month', date: '2026-10-31', stepsBack: 2 }, '2026-10-31')).toEqual(
      {
        period: 'month',
        date: '2026-11-01',
        stepsBack: 1,
      },
    );
  });

  it('returns to the server current period instead of guessing today on the device', () => {
    expect(nextPeriod({ period: 'day', date: '2026-12-06', stepsBack: 1 }, '2026-12-06')).toEqual({
      period: 'day',
      date: null,
      stepsBack: 0,
    });
  });
});
