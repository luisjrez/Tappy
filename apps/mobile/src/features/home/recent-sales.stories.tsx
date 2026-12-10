import type { Meta, StoryObj } from '@storybook/react-native';
import { fn } from 'storybook/test';

import { catalogRow } from '@/catalog/fixtures';
import { StoryFrame } from '@/catalog/story-frame';

import { RecentSalesCard } from './home-cards';

const meta = {
  title: 'Inicio/Cobros recientes',
  component: RecentSalesCard,
  decorators: [StoryFrame],
  args: {
    state: {
      kind: 'ready',
      refreshFailed: false,
      data: [
        catalogRow({ id: 'sale-1', status: 'paid' }),
        catalogRow({ id: 'sale-2', status: 'open', concept: 'Café de olla', amountCents: 4500 }),
        catalogRow({ id: 'sale-3', status: 'review', reference: 'P3W8N2C6LD' }),
      ],
    },
    today: '2026-12-08',
    onRetry: fn(),
    onOpen: fn(),
    onOpenAll: fn(),
  },
  parameters: {
    ticket: 'M17b',
    design: 'Pen F6JGRG · 01·01 Inicio (sNbJ1)',
    screen: 'home-recent',
    state: 'ready',
    testID: 'home-recent-title',
  },
} satisfies Meta<typeof RecentSalesCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const CobrosRecientes: Story = {};

export const CobrosRecientesVacio: Story = {
  args: { state: { kind: 'ready', refreshFailed: false, data: [] } },
  parameters: { state: 'empty', testID: 'home-recent-empty' },
};

export const CobrosRecientesCargando: Story = {
  args: { state: { kind: 'loading' } },
  parameters: { state: 'loading', testID: 'home-recent-loading' },
};

export const CobrosRecientesError: Story = {
  args: { state: { kind: 'error' } },
  parameters: { state: 'error', testID: 'home-recent-error' },
};
