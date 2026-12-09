import type { Meta, StoryObj } from '@storybook/react-native';
import { fn } from 'storybook/test';

import { ShareReceiptView } from './share-receipt';

const meta = {
  title: 'Cobro/Compartir comprobante',
  component: ShareReceiptView,
  args: { state: { kind: 'idle' }, onShare: fn() },
  parameters: {
    ticket: 'M23',
    design: 'Pen F6JGRG · 02·02 Pago confirmado (SNREi)',
    testID: 'charge-share-receipt',
  },
} satisfies Meta<typeof ShareReceiptView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Disponible: Story = {
  parameters: { state: 'receipt-ready' },
};

export const Preparando: Story = {
  args: { state: { kind: 'loading' } },
  parameters: { state: 'loading' },
};

export const SinRecepcionConfirmada: Story = {
  args: { state: { kind: 'unavailable' } },
  parameters: { state: 'receipt-unavailable', testID: 'charge-receipt-unavailable' },
};

export const SinConexion: Story = {
  args: { state: { kind: 'unreachable' } },
  parameters: { state: 'error', testID: 'charge-receipt-unreachable' },
};

export const HojaNoDisponible: Story = {
  args: { state: { kind: 'share_failed' } },
  parameters: { state: 'share-failed', testID: 'charge-receipt-share-failed' },
};

export const EsperaPorCuota: Story = {
  args: { state: { kind: 'quota', seconds: 42 } },
  parameters: { state: 'quota', testID: 'charge-receipt-quota' },
};

export const FallaDelServidor: Story = {
  args: { state: { kind: 'failed', reference: 'REQ-7Q2M' } },
  parameters: { state: 'server-error', testID: 'charge-receipt-failed' },
};
