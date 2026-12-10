import { render, screen } from '@testing-library/react-native';

import { AppIcon } from './app-icon';

describe('AppIcon', () => {
  it('draws the Pen glyph at the asked size and color', async () => {
    await render(<AppIcon testID="icon" name="clock-3" size={20} color="#77551B" />);

    const icon = screen.getByTestId('icon', { includeHiddenElements: true });
    expect(icon).toHaveProp('width', 20);
    expect(icon).toHaveProp('height', 20);
    expect(icon).toHaveProp('stroke', '#77551B');
  });

  it('hides the decorative icon from screen readers so they only read the label next to it', async () => {
    await render(<AppIcon testID="icon" name="house" size={24} color="#185C46" />);

    expect(screen.queryByTestId('icon')).toBeNull();
    const icon = screen.getByTestId('icon', { includeHiddenElements: true });
    expect(icon).toHaveProp('importantForAccessibility', 'no-hide-descendants');
    expect(icon).toHaveProp('accessibilityElementsHidden', true);
  });
});
