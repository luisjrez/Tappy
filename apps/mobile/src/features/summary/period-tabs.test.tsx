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

  it('lets the history menu move under its label when the text is large', async () => {
    await renderHistory(2);

    expect(screen.getByTestId('history-filter-row')).toHaveStyle({
      flexDirection: 'column',
      alignItems: 'flex-start',
    });
  });
});
