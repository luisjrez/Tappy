import { render, screen } from '@testing-library/react-native';

import { catalogRow } from '@/catalog/fixtures';

import { RecentSalesCard, TodayReceivedHero } from './home-cards';

const retry = jest.fn();

describe('TodayReceivedHero', () => {
  it('keeps the largest received amount on one line and shrinks it instead of wrapping', async () => {
    await render(
      <TodayReceivedHero
        state={{
          kind: 'ready',
          refreshFailed: false,
          data: {
            receivedCents: 100_000_000,
            transfers: 1,
            updatedAt: Date.UTC(2026, 11, 8, 18, 5),
          },
        }}
        onRetry={retry}
      />,
    );

    expect(screen.getByTestId('home-today-received')).toHaveTextContent('$1,000,000.00');
    expect(screen.getByTestId('home-today-received')).toHaveProp('numberOfLines', 1);
    expect(screen.getByTestId('home-today-received')).toHaveProp('adjustsFontSizeToFit', true);
  });
});

describe('RecentSalesCard', () => {
  it('shows only the time for today and only the short date for older charges like the Pen', async () => {
    const todayRow = catalogRow({ id: 'today', createdAt: '2026-12-08T16:42:00Z' });
    const olderRow = catalogRow({ id: 'older', createdAt: '2026-12-05T16:42:00Z' });
    await render(
      <RecentSalesCard
        state={{ kind: 'ready', refreshFailed: false, data: [todayRow, olderRow] }}
        today="2026-12-08"
        onRetry={retry}
        onOpen={retry}
        onOpenAll={retry}
      />,
    );

    expect(screen.getByTestId('home-recent-today')).toHaveTextContent(/· 10:42\sa\.m\./);
    expect(screen.getByTestId('home-recent-today')).not.toHaveTextContent(/dic/);
    expect(screen.getByTestId('home-recent-older')).toHaveTextContent(/· 5 dic\$300/);
  });
});
