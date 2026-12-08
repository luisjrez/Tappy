import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import type { AppEnvironment } from '@/config/environment';

import { HelpScreen } from './help-screen';
import { WelcomeScreen } from './welcome-screen';

const preview: AppEnvironment = {
  name: 'preview',
  apiUrl: 'https://api.example.test',
  label: 'Prueba',
};

const renderApp = (environment: AppEnvironment | null) =>
  renderRouter(
    {
      index: () => <WelcomeScreen environment={environment} />,
      help: () => <HelpScreen />,
    },
    { initialUrl: '/' },
  );

describe('welcome', () => {
  beforeEach(() => {
    jest.spyOn(global, 'fetch').mockRejectedValue(new Error('API unavailable'));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('opens without contacting the API and names the test environment', async () => {
    await renderApp(preview);

    expect(
      screen.getByRole('header', { name: 'Cobra con CoDi desde tu celular' }),
    ).toBeOnTheScreen();
    expect(screen.getByText('Entorno de prueba · sin dinero real')).toBeOnTheScreen();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('still opens and warns when the embedded configuration is invalid', async () => {
    await renderApp(null);

    expect(
      screen.getByRole('header', { name: 'Cobra con CoDi desde tu celular' }),
    ).toBeOnTheScreen();
    expect(screen.getByText('Configuración no válida')).toBeOnTheScreen();
  });

  it('navigates to local help that only promises the QR channel', async () => {
    await renderApp(preview);

    await fireEvent.press(screen.getByRole('button', { name: '¿Cómo funciona?' }));

    expect(await screen.findByRole('header', { name: '¿Qué es CoDi?' })).toBeOnTheScreen();
    expect(screen).toHavePathname('/help');
    expect(
      screen.getByText('Tu cliente escanea el QR desde la app de su banco.'),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/enlace|celular de tu cliente|NFC/)).toBeNull();
  });
});
