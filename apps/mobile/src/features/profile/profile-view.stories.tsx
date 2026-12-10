import type { Meta, StoryObj } from '@storybook/react-native';
import { fn } from 'storybook/test';

import { StoryFrame } from '@/catalog/story-frame';

import { ProfileView } from './profile-view';

const meta = {
  title: 'Perfil/Pantalla',
  component: ProfileView,
  decorators: [StoryFrame],
  args: {
    title: 'Panadería Aurora',
    identityLine: 'operadora@tappy.example · Operador',
    receiver: {
      kind: 'ready',
      refreshFailed: false,
      data: {
        kind: 'configured',
        receiver: {
          beneficiaryName: 'Panadería Aurora SA de CV',
          maskedAccount: '**************4821',
          enabled: true,
          canIssue: true,
          blockedReason: null,
        },
      },
    },
    onChangeMerchant: null,
    demo: false,
    onHelp: fn(),
    onSignOut: fn(),
    onRestartDemo: fn(),
  },
  parameters: {
    ticket: 'M17b',
    design: 'Pen F6JGRG · 05·03 Perfil (ENMkn)',
    screen: 'profile',
    state: 'ready',
    testID: 'profile-receiver',
  },
} satisfies Meta<typeof ProfileView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ConCuenta: Story = {};

export const SinCuentaPreparada: Story = {
  args: { receiver: { kind: 'ready', refreshFailed: false, data: { kind: 'missing' } } },
  parameters: { state: 'empty' },
};

export const Cargando: Story = {
  args: { receiver: { kind: 'loading' } },
  parameters: { state: 'loading' },
};

export const SinConexion: Story = {
  args: { receiver: { kind: 'error' } },
  parameters: { state: 'error' },
};
