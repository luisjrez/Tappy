import type { Meta, StoryObj } from '@storybook/react-native';
import { fn } from 'storybook/test';

import { ChargeCapture } from './charge-capture';

const meta = {
  title: 'Cobro/Captura',
  component: ChargeCapture,
  args: {
    amount: '300',
    concept: 'Pedido de pan',
    onAmountChange: fn(),
    onConceptChange: fn(),
    onReview: fn(),
    onClose: fn(),
  },
  parameters: {
    ticket: 'M17c',
    design: 'Pen F6JGRG · Nuevo cobro (bZdvV)',
    testID: 'charge-amount',
    layout: 'fullscreen',
  },
} satisfies Meta<typeof ChargeCapture>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ConMonto: Story = { parameters: { state: 'normal' } };

export const Vacio: Story = {
  args: { amount: '', concept: '' },
  parameters: { state: 'empty' },
};

export const MontoNoValido: Story = {
  args: { amount: '0', amountError: 'El monto debe ser mayor a cero.' },
  parameters: { state: 'error', testID: 'charge-amount-error' },
};
