import type { Meta, StoryObj } from '@storybook/react-native';

import { catalogRow, LONGEST_AMOUNT_CENTS, LONGEST_CONCEPT } from '@/catalog/fixtures';

import { SaleRowItem } from './sale-row';

const ignoreOpen = (saleId: string) => saleId;

const meta = {
  title: 'Componentes/Fila de cobro',
  component: SaleRowItem,
  args: {
    testID: 'story-sale-row',
    statusTestID: 'story-sale-row-status',
    amountTestID: 'story-sale-row-amount',
    row: catalogRow(),
    moment: 'date-time',
    onOpen: ignoreOpen,
  },
  parameters: {
    ticket: 'M13',
    design: 'Pen F6JGRG · 02·01 Historial (PBvYy)',
    testID: 'story-sale-row',
  },
} satisfies Meta<typeof SaleRowItem>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Pendiente: Story = { parameters: { state: 'open' } };

export const Pagado: Story = {
  args: { row: catalogRow({ status: 'paid' }) },
  parameters: { state: 'paid' },
};

export const EnRevision: Story = {
  args: { row: catalogRow({ status: 'review' }) },
  parameters: { state: 'review' },
};

export const MontoMaximo: Story = {
  args: { row: catalogRow({ amountCents: LONGEST_AMOUNT_CENTS, concept: LONGEST_CONCEPT }) },
  parameters: { state: 'longest-amount' },
};
