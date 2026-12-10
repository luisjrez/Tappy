import type { Decorator, Meta, StoryObj } from '@storybook/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DemoBanner } from './demo-banner';
import { SimulatePaymentButton } from './simulate-payment-button';

const phoneMetrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

const withSafeArea: Decorator = (Story) => (
  <SafeAreaProvider initialMetrics={phoneMetrics}>
    <Story />
  </SafeAreaProvider>
);

const storyQueries = new QueryClient();

const withQueries: Decorator = (Story) => (
  <QueryClientProvider client={storyQueries}>
    <Story />
  </QueryClientProvider>
);

const meta = {
  title: 'Demostración/Controles',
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

export const SimularPago: Story = {
  decorators: [withQueries],
  render: () => <SimulatePaymentButton saleId="catalog-sale" />,
  parameters: { state: 'demo-simulate', testID: 'demo-simulate-payment' },
};
