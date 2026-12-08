import type { Meta, StoryObj } from '@storybook/react-native';

import { StatusBadge } from './status-badge';

const meta = {
  title: 'Componentes/Estado',
  component: StatusBadge,
  args: { testID: 'story-status' },
  parameters: { ticket: 'M04', design: 'Pen F6JGRG · Status Badge (t6qZh6)' },
} satisfies Meta<typeof StatusBadge>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Pendiente: Story = { args: { status: 'open' }, parameters: { state: 'open' } };

export const Recibido: Story = { args: { status: 'paid' }, parameters: { state: 'paid' } };

export const EnRevision: Story = { args: { status: 'review' }, parameters: { state: 'review' } };

export const Desconocido: Story = {
  args: { status: 'settled' },
  parameters: { state: 'unknown' },
};
