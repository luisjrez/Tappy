import type { Decorator, Meta, StoryObj } from '@storybook/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DemoBanner } from './demo-banner';

const phoneMetrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

const withSafeArea: Decorator = (Story) => (
  <SafeAreaProvider initialMetrics={phoneMetrics}>
    <Story />
  </SafeAreaProvider>
);

const meta = {
  title: 'Demostración/Aviso',
  component: DemoBanner,
  decorators: [withSafeArea],
  parameters: {
    ticket: 'M26',
    design: 'Pen F6JGRG · sin nodo propio; usa el tono de advertencia del sistema',
  },
} satisfies Meta<typeof DemoBanner>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ModoDemostracion: Story = {
  parameters: { state: 'demo', testID: 'demo-banner' },
};
