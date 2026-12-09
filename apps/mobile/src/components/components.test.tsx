import { fireEvent, render, screen } from '@testing-library/react-native';

import { AmountText } from './amount-text';
import { AppButton } from './app-button';
import { StatusBadge } from './status-badge';

describe('AppButton', () => {
  it('announces its label as a button and reports presses', async () => {
    const onPress = jest.fn();
    await render(<AppButton testID="pay" label="Cobrar $300" onPress={onPress} />);

    expect(screen.getByTestId('pay')).toHaveProp('accessibilityRole', 'button');
    expect(screen.getByTestId('pay')).toHaveTextContent('Cobrar $300');
    await fireEvent.press(screen.getByTestId('pay'));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not report presses while disabled and says so to assistive tech', async () => {
    const onPress = jest.fn();
    await render(<AppButton testID="pay" label="Cobrar" onPress={onPress} disabled />);

    await fireEvent.press(screen.getByTestId('pay'));

    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByTestId('pay')).toBeDisabled();
  });
});

describe('AmountText', () => {
  it('shows pesos and reads them aloud in words', async () => {
    await render(<AmountText testID="amount" cents={125075} />);

    expect(screen.getByTestId('amount')).toHaveTextContent('$1,250.75');
    expect(screen.getByTestId('amount')).toHaveProp(
      'accessibilityLabel',
      '1,250 pesos con 75 centavos',
    );
  });
});

describe('StatusBadge', () => {
  it('combines icon and text for a sale status', async () => {
    await render(<StatusBadge testID="status" status="paid" />);

    expect(screen.getByTestId('status')).toHaveTextContent('Pago recibido');
    expect(screen.getByTestId('status-icon', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.queryByTestId('status-icon')).toBeNull();
  });

  it('shows an unknown status as unknown, never as received', async () => {
    await render(<StatusBadge testID="status" status="settled" />);

    expect(screen.getByTestId('status')).toHaveTextContent('Estado desconocido');
  });
});
