import type { Meta, StoryObj } from '@storybook/react-native';

import { catalogSale } from '@/catalog/fixtures';

import { ChargeLedger } from './charge-ledger';

const meta = {
  title: 'Cobro/Detalle',
  component: ChargeLedger,
  args: { sale: catalogSale() },
  parameters: {
    ticket: 'M12',
    design: 'Pen F6JGRG · 02·02 Pago confirmado (SNREi)',
    testID: 'ledger-expected',
  },
} satisfies Meta<typeof ChargeLedger>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SinPagos: Story = { parameters: { state: 'empty' } };

export const Cubierto: Story = {
  args: {
    sale: catalogSale({
      status: 'paid',
      covered: true,
      confirmedAmountCents: 30010,
      transfers: [
        {
          amountCents: 30010,
          occurredAt: '2026-12-08T18:04:00Z',
          datedBy: 'payment',
          receivedAt: '2026-12-08T18:04:05Z',
          providerTransactionId: null,
        },
      ],
    }),
  },
  parameters: { state: 'paid' },
};

export const ConIncidencia: Story = {
  args: {
    sale: catalogSale({
      status: 'review',
      covered: true,
      confirmedAmountCents: 60020,
      transfers: [
        {
          amountCents: 30010,
          occurredAt: '2026-12-08T18:04:00Z',
          datedBy: 'payment',
          receivedAt: '2026-12-08T18:04:05Z',
          providerTransactionId: null,
        },
        {
          amountCents: 30010,
          occurredAt: null,
          datedBy: 'reception',
          receivedAt: '2026-12-08T18:09:00Z',
          providerTransactionId: null,
        },
      ],
      exceptions: [
        {
          id: 'exception-1',
          reason: 'double_reception',
          expectedAmountCents: 30010,
          receivedAmountCents: 30010,
          createdAt: '2026-12-08T18:09:01Z',
          resolvedAt: null,
        },
      ],
    }),
  },
  parameters: { state: 'review' },
};
