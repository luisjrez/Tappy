import type { Meta, StoryObj } from '@storybook/react-native';
import { fn } from 'storybook/test';

import { InvalidLinkNotice, LinkRequestedNotice, PasswordChangedNotice } from './recovery-notice';

const meta = {
  title: 'Acceso/Recuperar contraseña',
  component: LinkRequestedNotice,
  args: { onAction: fn() },
  parameters: {
    ticket: 'M22',
    design: 'Pen F6JGRG · Flujo 00 · Primer uso (Fpyt2)',
    testID: 'forgot-sent',
  },
} satisfies Meta<typeof LinkRequestedNotice>;

export default meta;

type Story = StoryObj<typeof meta>;

export const EnlaceSolicitado: Story = {
  parameters: { state: 'link-requested' },
};

export const EnlaceNoValido: Story = {
  render: InvalidLinkNotice,
  parameters: { state: 'invalid-link', testID: 'reset-invalid' },
};

export const ContrasenaActualizada: Story = {
  render: PasswordChangedNotice,
  parameters: { state: 'password-changed', testID: 'reset-done' },
};
