import type { Meta, StoryObj } from '@storybook/react-native';

import { View } from 'react-native';

import type { PeriodSummary } from '@/api/summary';
import { BrandBand } from '@/components/brand-band';

import { SummaryDetails, SummaryHero } from './summary-parts';

const SummaryTotals = ({ summary }: { summary: PeriodSummary }) => (
  <View>
    <BrandBand>
      <SummaryHero summary={summary} current={false} />
    </BrandBand>
    <SummaryDetails summary={summary} />
  </View>
);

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
  days: [],
};

const meta = {
  title: 'Resumen/Totales',
  component: SummaryTotals,
  args: { summary: week },
  parameters: { ticket: 'M14', design: 'Pen F6JGRG · 03·01 Resumen semanal (wjxuh)' },
} satisfies Meta<typeof SummaryTotals>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Semana: Story = { parameters: { state: 'week' } };

export const MesConFechaDeRecepcion: Story = {
  args: {
    summary: {
      ...week,
      period: 'month',
      start: '2026-12-01',
      end: '2026-12-31',
      receptionDatedTransfers: 3,
    },
  },
  parameters: { state: 'reception-dated', design: 'Pen F6JGRG · 03·03 Resumen mensual (fYZ42)' },
};

export const DiaSinCobros: Story = {
  args: {
    summary: {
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
    },
  },
  parameters: { state: 'empty', design: 'Pen F6JGRG · 03·04 Día sin cobros (x1TGmD)' },
};
