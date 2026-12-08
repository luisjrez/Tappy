import type { Meta, StoryObj } from '@storybook/react-native';

import { LONGEST_AMOUNT_CENTS, LONGEST_CONCEPT } from '@/catalog/fixtures';

import { OutcomeMessage, type Payee, ReviewCard } from './charge-form';

const payee: Payee = {
  beneficiaryName: 'Panadería Aurora SA de CV',
  maskedAccount: '**************4821',
};

const meta = {
  title: 'Cobro/Revisión',
  component: ReviewCard,
  args: { amountCents: 30010, concept: 'Pedido de pan', payee },
  parameters: {
    ticket: 'M08',
    design: 'Pen F6JGRG · 01·02 Nuevo cobro (dxLYq)',
    testID: 'review-amount',
  },
} satisfies Meta<typeof ReviewCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Revisar: Story = { parameters: { state: 'normal' } };

export const MontoMaximoConConcepto: Story = {
  args: { amountCents: LONGEST_AMOUNT_CENTS, concept: LONGEST_CONCEPT },
  parameters: { state: 'longest-amount' },
};

export const ErrorAlCrear: Story = {
  render: () => (
    <OutcomeMessage
      testID="charge-outcome"
      title="No pudimos crear el cobro"
      message="Revisa tu internet. Si ya lo habías confirmado, no lo repitas: lo buscaremos primero."
      tone="error"
    />
  ),
  parameters: { state: 'error', testID: 'charge-outcome' },
};
