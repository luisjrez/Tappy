import type { Meta, StoryObj } from '@storybook/react-native';
import { fn } from 'storybook/test';

import { AppButton } from './app-button';

const meta = {
  title: 'Componentes/Botón',
  component: AppButton,
  args: { testID: 'story-button', onPress: fn() },
  parameters: { ticket: 'M04', design: 'Pen JXTAb · Button Primary (t6qZh6)' },
} satisfies Meta<typeof AppButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Principal: Story = {
  args: { label: 'Cobrar $300' },
  parameters: { state: 'default' },
};

export const Deshabilitado: Story = {
  args: { label: 'Cobrar', disabled: true },
  parameters: { state: 'disabled' },
};

export const TextoLargo: Story = {
  args: { label: 'Entrega el pedido solo cuando veas «Pago recibido» en esta pantalla' },
  parameters: { state: 'long text' },
};

export const Inverso: Story = {
  args: { label: 'Iniciar sesión', variant: 'inverse' },
  parameters: { state: 'inverse on brand surface' },
};
