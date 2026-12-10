import type { Meta, StoryObj } from '@storybook/react-native';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { fn } from 'storybook/test';

import { StoryFrame } from '@/catalog/story-frame';
import { space } from '@/theme/tokens';

import { ProfileBand, ProfileView } from './profile-view';

type ProfilePageProps = ComponentProps<typeof ProfileView> & {
  title: string;
  email: string;
  role: string;
};

const stayHere = () => undefined;

const styles = StyleSheet.create({
  body: { paddingTop: space[20], paddingHorizontal: space[20], paddingBottom: space[24] },
});

const ProfilePage = ({ title, email, role, ...view }: ProfilePageProps) => (
  <View>
    <ProfileBand title={title} email={email} role={role} onBack={stayHere} />
    <View style={styles.body}>
      <ProfileView {...view} />
    </View>
  </View>
);

const meta = {
  title: 'Perfil/Pantalla',
  component: ProfilePage,
  decorators: [StoryFrame],
  args: {
    title: 'Panadería Aurora',
    email: 'operadora@tappy.example',
    role: 'Operador',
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
    layout: 'fullscreen',
  },
} satisfies Meta<typeof ProfilePage>;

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
