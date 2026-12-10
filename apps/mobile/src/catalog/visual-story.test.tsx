import { render, screen } from '@testing-library/react-native';

import { SafeAreaProvider } from 'react-native-safe-area-context';

import { VisualStory } from './visual-story';

const phoneMetrics = {
  frame: { x: 0, y: 0, width: 402, height: 874 },
  insets: { top: 62, right: 0, bottom: 34, left: 0 },
};

const renderStory = (id: string) =>
  render(
    <SafeAreaProvider initialMetrics={phoneMetrics}>
      <VisualStory id={id} />
    </SafeAreaProvider>,
  );

const fullScreens = [
  'capture--con-monto',
  'charge-state--esperando-pago',
  'charge-state--pago-recibido',
  'charge-state--no-vigente',
  'charge-state--sin-conexion',
  'history--con-cobros',
  'summary-screen--semana-con-cobros',
  'profile--con-cuenta',
];

describe('VisualStory', () => {
  it.each(fullScreens)('should draw the %s screen edge to edge like the Pen frame', async (id) => {
    await renderStory(id);

    expect(screen.getByTestId(`visual-story-${id}`)).toHaveProp('contentContainerStyle', {
      flexGrow: 1,
    });
  });

  it('should keep a component story inside the padded catalog frame', async () => {
    await renderStory('button--principal');

    expect(screen.getByTestId('visual-story-button--principal')).not.toHaveProp(
      'contentContainerStyle',
      { flexGrow: 1 },
    );
  });
});
