import { render, screen } from '@testing-library/react-native';

import { HistoryList } from '@/features/history/history-list';

import { PeriodTabs } from './summary-parts';

const mockFontScale = jest.fn(() => 1);

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: 393, height: 852, scale: 3, fontScale: mockFontScale() }),
}));

const renderTabs = async (fontScale: number) => {
  mockFontScale.mockReturnValue(fontScale);
  await render(<PeriodTabs selected="week" onSelect={jest.fn()} />);
};

const renderHistory = async (fontScale: number) => {
  mockFontScale.mockReturnValue(fontScale);
  await render(
    <HistoryList
      state={{ kind: 'loading' }}
      filterKey="all"
      more="none"
      today="2026-12-09"
      receivedByDay={new Map()}
      onSelectFilter={jest.fn()}
      onLoadMore={jest.fn()}
      onRetry={jest.fn()}
      onOpen={jest.fn()}
    />,
  );
};

describe('controls on the brand band', () => {
  it('lays the period segments side by side at the default text size', async () => {
    await renderTabs(1);

    expect(screen.getByTestId('summary-periods')).toHaveStyle({ flexDirection: 'row' });
  });

  it('stacks the period segments so no label breaks mid word when the text is large', async () => {
    await renderTabs(2);

    expect(screen.getByTestId('summary-periods')).toHaveStyle({ flexDirection: 'column' });
  });

  it('keeps the history title and filter pill on one row when the text is large', async () => {
    await renderHistory(2);

    expect(screen.getByTestId('screen-title')).toHaveProp('adjustsFontSizeToFit', true);
    expect(screen.getByTestId('screen-title')).toHaveProp('numberOfLines', 1);
    expect(screen.getByText('Todos')).toHaveProp('maxFontSizeMultiplier', 1.3);
  });
});
