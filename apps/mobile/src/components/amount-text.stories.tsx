import type { Meta, StoryObj } from '@storybook/react-native';

import { AmountText } from './amount-text';

const meta = {
  title: 'Componentes/Importe',
  component: AmountText,
  args: { testID: 'story-amount' },
  parameters: { ticket: 'M04', design: 'Pen f5QLn · Amount Entry (t6qZh6)' },
} satisfies Meta<typeof AmountText>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Grande: Story = {
  args: { cents: 30000, size: 'large' },
  parameters: { state: 'large' },
};

export const ConCentavos: Story = {
  args: { cents: 125075 },
  parameters: { state: 'centavos' },
};

export const Maximo: Story = {
  args: { cents: 99999999, size: 'large' },
  parameters: { state: 'long amount' },
};
