import type { Meta, StoryObj } from '@storybook/react-native';
import { fn } from 'storybook/test';

import type { PeriodSummary } from '@/api/summary';
import { StoryFrame } from '@/catalog/story-frame';

import { SummaryView } from './summary-view';

const week: PeriodSummary = {
  period: 'week',
  start: '2026-12-07',
  end: '2026-12-13',
  timezone: 'America/Mexico_City',
  counts: {
    received_amount_cents: 648000,
    currency: 'MXN',
    transfer_count: 42,
    covered_sale_count: 40,
    review_sale_count: 2,
    open_exception_count: 1,
  },
  receptionDatedTransfers: 0,
  days: [
    { date: '2026-12-07', receivedCents: 120000, transferCount: 8 },
    { date: '2026-12-08', receivedCents: 98000, transferCount: 6 },
    { date: '2026-12-09', receivedCents: 0, transferCount: 0 },
  ],
};

const emptyDay: PeriodSummary = {
  ...week,
  period: 'day',
  start: '2026-12-08',
  end: '2026-12-08',
  counts: {
    received_amount_cents: 0,
    currency: 'MXN',
    transfer_count: 0,
    covered_sale_count: 0,
    review_sale_count: 0,
    open_exception_count: 0,
  },
  days: [],
};

const meta = {
  title: 'Resumen/Pantalla',
  component: SummaryView,
  decorators: [StoryFrame],
  args: {
    state: { kind: 'ready', refreshFailed: false, data: week },
    period: 'week',
    failure: 'unreachable',
    canGoForward: false,
    onSelectPeriod: fn(),
    onPrevious: fn(),
    onNext: fn(),
    onRetry: fn(),
    onStartCharge: fn(),
  },
  parameters: {
    ticket: 'M17b',
    design: 'Pen F6JGRG · 03·01 Resumen semanal (wjxuh)',
    screen: 'summary',
    state: 'ready',
    testID: 'summary-previous',
    layout: 'fullscreen',
  },
} satisfies Meta<typeof SummaryView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SemanaConCobros: Story = {};

export const DiaSinCobros: Story = {
  args: { state: { kind: 'ready', refreshFailed: false, data: emptyDay }, period: 'day' },
  parameters: { state: 'empty', design: 'Pen F6JGRG · 03·04 Día sin cobros (x1TGmD)' },
};

export const Cargando: Story = {
  args: { state: { kind: 'loading' } },
  parameters: { state: 'loading', testID: 'summary-loading' },
};

export const SinConexion: Story = {
  args: { state: { kind: 'error' } },
  parameters: { state: 'error', testID: 'summary-error' },
};

export const SinAcceso: Story = {
  args: { state: { kind: 'error' }, failure: 'no_access' },
  parameters: { state: 'no-access', testID: 'summary-error' },
};
