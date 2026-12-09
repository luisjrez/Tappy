import { render, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { AppSymbol } from './app-symbol';

const mockFontScale = jest.fn();

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: 360, height: 640, scale: 3, fontScale: mockFontScale() }),
}));

const renderSymbol = () =>
  render(
    <AppSymbol
      testID="symbol"
      name={{ ios: 'clock', android: 'schedule' }}
      size={24}
      tintColor="#000000"
    />,
  );

describe('AppSymbol', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('keeps an Android icon inside its box when the system text is at 200%', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    mockFontScale.mockReturnValue(2);
    await renderSymbol();

    const symbol = screen.getByTestId('symbol', { includeHiddenElements: true });
    expect(symbol).toHaveProp('size', 12);
    expect(symbol).toHaveStyle({ width: 24, height: 24 });
  });

  it('draws iOS symbols at their own size because they do not follow the text scale', async () => {
    mockFontScale.mockReturnValue(2);
    await renderSymbol();

    const symbol = screen.getByTestId('symbol', { includeHiddenElements: true });
    expect(symbol).toHaveProp('size', 24);
    expect(symbol).toHaveStyle({ width: 24, height: 24 });
  });

  it('hides the decorative icon from screen readers so they only read the label next to it', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    mockFontScale.mockReturnValue(1);
    await renderSymbol();

    expect(screen.queryByTestId('symbol')).toBeNull();
    const symbol = screen.getByTestId('symbol', { includeHiddenElements: true });
    expect(symbol).toHaveProp('importantForAccessibility', 'no-hide-descendants');
    expect(symbol).toHaveProp('accessibilityElementsHidden', true);
  });
});
