import { render, screen } from '@testing-library/react-native';

import { TodayReceivedHero } from './home-cards';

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
