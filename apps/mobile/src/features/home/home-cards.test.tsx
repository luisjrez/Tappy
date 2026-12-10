import { render, screen } from '@testing-library/react-native';

import { TodayReceivedCard } from './home-cards';

const retry = jest.fn();

describe('TodayReceivedCard', () => {
  it('keeps the largest received amount on one line and shrinks it instead of wrapping', async () => {
    await render(
      <TodayReceivedCard
        state={{
          kind: 'ready',
          refreshFailed: false,
          data: { receivedCents: 100_000_000, updatedAt: Date.UTC(2026, 11, 8, 18, 5) },
        }}
        onRetry={retry}
      />,
    );

    expect(screen.getByTestId('home-today-received')).toHaveTextContent('$1,000,000.00');
    expect(screen.getByTestId('home-today-received')).toHaveProp('numberOfLines', 1);
    expect(screen.getByTestId('home-today-received')).toHaveProp('adjustsFontSizeToFit', true);
  });
});
