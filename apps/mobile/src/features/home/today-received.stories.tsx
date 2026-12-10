import type { Meta, StoryObj } from '@storybook/react-native';
import type { ReactNode } from 'react';
import { fn } from 'storybook/test';

import { LONGEST_AMOUNT_CENTS } from '@/catalog/fixtures';
import { StoryFrame } from '@/catalog/story-frame';
import { BrandBand } from '@/components/brand-band';

import { TodayReceivedHero } from './home-cards';

const OnBrand = (Story: () => ReactNode) => (
  <BrandBand>
    <Story />
  </BrandBand>
);

const UPDATED_AT = Date.UTC(2026, 11, 8, 18, 5);

const meta = {
  title: 'Inicio/Recibido hoy',
  component: TodayReceivedHero,
  decorators: [OnBrand, StoryFrame],
  args: {
    state: {
      kind: 'ready',
      refreshFailed: false,
      data: { receivedCents: 248050, transfers: 8, updatedAt: UPDATED_AT },
    },
    onRetry: fn(),
  },
  parameters: {
    ticket: 'M17b',
    design: 'Pen F6JGRG · 01·01 Inicio (sNbJ1)',
    screen: 'home-today',
    state: 'ready',
    testID: 'home-today-received',
  },
} satisfies Meta<typeof TodayReceivedHero>;

export default meta;

type Story = StoryObj<typeof meta>;

export const RecibidoHoy: Story = {};

export const RecibidoHoyMontoMaximo: Story = {
  args: {
    state: {
      kind: 'ready',
      refreshFailed: false,
      data: { receivedCents: LONGEST_AMOUNT_CENTS, transfers: 176, updatedAt: UPDATED_AT },
    },
  },
  parameters: { state: 'longest-amount' },
};

export const RecibidoHoySinCobros: Story = {
  args: {
    state: {
      kind: 'ready',
      refreshFailed: false,
      data: { receivedCents: 0, transfers: 0, updatedAt: UPDATED_AT },
    },
  },
  parameters: { state: 'empty' },
};

export const RecibidoHoyCargando: Story = {
  args: { state: { kind: 'loading' } },
  parameters: { state: 'loading', testID: 'home-today-loading' },
};

export const RecibidoHoyError: Story = {
  args: { state: { kind: 'error' } },
  parameters: { state: 'error', testID: 'home-today-error' },
};
