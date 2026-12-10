import type { Meta, StoryObj } from '@storybook/react-native';
import { fn } from 'storybook/test';

import { catalogRow, LONGEST_AMOUNT_CENTS, LONGEST_CONCEPT } from '@/catalog/fixtures';

import { HistoryList } from './history-list';

const meta = {
  title: 'Historial/Lista',
  component: HistoryList,
  args: {
    state: {
      kind: 'ready',
      refreshFailed: false,
      data: [
        catalogRow({ id: 'sale-1', status: 'paid' }),
        catalogRow({ id: 'sale-2', status: 'open', concept: 'Café de olla', amountCents: 4500 }),
        catalogRow({
          id: 'sale-3',
          status: 'review',
          reference: 'P3W8N2C6LD',
          createdAt: '2026-12-07T23:40:00Z',
        }),
      ],
    },
    filterKey: 'all',
    more: 'available',
    today: '2026-12-08',
    receivedByDay: new Map([
      ['2026-12-08', 30010],
      ['2026-12-07', 0],
    ]),
    onSelectFilter: fn(),
    onLoadMore: fn(),
    onRetry: fn(),
    onOpen: fn(),
  },
  parameters: {
    ticket: 'M17b',
    design: 'Pen F6JGRG · 02·01 Historial (PBvYy)',
    screen: 'history',
    state: 'ready',
    testID: 'history-load-more',
    layout: 'fullscreen',
  },
} satisfies Meta<typeof HistoryList>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ConCobros: Story = {};

export const MontoMaximo: Story = {
  args: {
    state: {
      kind: 'ready',
      refreshFailed: false,
      data: [
        catalogRow({
          id: 'sale-1',
          status: 'paid',
          amountCents: LONGEST_AMOUNT_CENTS,
          concept: LONGEST_CONCEPT,
        }),
      ],
    },
    more: 'none',
  },
  parameters: { state: 'longest-amount', testID: 'history-row-sale-1' },
};

export const SinCobros: Story = {
  args: {
    state: { kind: 'ready', refreshFailed: false, data: [] },
    filterKey: 'review',
    more: 'none',
  },
  parameters: { state: 'empty', testID: 'history-empty' },
};

export const Cargando: Story = {
  args: { state: { kind: 'loading' }, more: 'none' },
  parameters: { state: 'loading', testID: 'history-loading' },
};

export const SinConexion: Story = {
  args: { state: { kind: 'error' }, more: 'none' },
  parameters: { state: 'error', testID: 'history-error' },
};
