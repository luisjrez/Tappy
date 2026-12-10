import { fireEvent, render, screen } from '@testing-library/react-native';

import { LONGEST_AMOUNT_CENTS, catalogRow } from '@/catalog/fixtures';

import { AmountText } from './amount-text';
import { AppButton } from './app-button';
import { SaleRowItem } from './sale-row';
import { StatusBadge } from './status-badge';

const mockFontScale = jest.fn(() => 1);

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: 393, height: 852, scale: 3, fontScale: mockFontScale() }),
}));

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

  it('keeps a large amount on one line and shrinks it instead of wrapping', async () => {
    await render(<AmountText testID="amount" cents={100_000_000} size="large" />);

    expect(screen.getByTestId('amount')).toHaveProp('numberOfLines', 1);
    expect(screen.getByTestId('amount')).toHaveProp('adjustsFontSizeToFit', true);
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

describe('SaleRowItem', () => {
  afterEach(() => {
    mockFontScale.mockReset();
    mockFontScale.mockReturnValue(1);
  });

  const renderRow = async (fontScale: number) => {
    mockFontScale.mockReturnValue(fontScale);
    await render(
      <SaleRowItem
        testID="row"
        statusTestID="row-status"
        amountTestID="row-amount"
        row={catalogRow({ amountCents: LONGEST_AMOUNT_CENTS })}
        moment="date-time"
        onOpen={jest.fn()}
      />,
    );
  };

  it('reads like the Pen row: concept, then status and time as text', async () => {
    await render(
      <SaleRowItem
        testID="row"
        statusTestID="row-status"
        amountTestID="row-amount"
        row={catalogRow({ status: 'paid' })}
        moment="time"
        onOpen={jest.fn()}
      />,
    );

    expect(screen.getByTestId('row-status-title')).toHaveTextContent('Pedido de pan');
    expect(screen.getByTestId('row-status')).toHaveTextContent(/^Pago recibido · 12:03/);
    expect(screen.getByTestId('row-status-icon', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByTestId('row-amount')).toHaveTextContent('$300.10');
  });

  it('says the day too when the list is not grouped by day', async () => {
    await renderRow(1);

    expect(screen.getByTestId('row-status')).toHaveTextContent(/^Pendiente · 8 dic, 12:03/);
  });

  it('falls back to the reference when the charge has no concept', async () => {
    await render(
      <SaleRowItem
        testID="row"
        statusTestID="row-status"
        amountTestID="row-amount"
        row={catalogRow({ concept: null })}
        moment="time"
        onOpen={jest.fn()}
      />,
    );

    expect(screen.getByTestId('row-status-title')).toHaveTextContent('K7Q2M9X4TB');
  });

  it('keeps the amount on one line beside the status at the default text size', async () => {
    await renderRow(1);

    expect(screen.getByTestId('row-amount')).toHaveProp('numberOfLines', 1);
    expect(screen.getByTestId('row')).toHaveStyle({ flexDirection: 'row' });
  });

  it('puts the status under a whole amount when the text is large', async () => {
    await renderRow(2);

    expect(screen.getByTestId('row-amount')).toHaveTextContent('$1,000,000.00');
    expect(screen.getByTestId('row-amount')).toHaveProp('numberOfLines', 1);
    expect(screen.getByTestId('row')).toHaveStyle({ flexDirection: 'column' });
  });
});
