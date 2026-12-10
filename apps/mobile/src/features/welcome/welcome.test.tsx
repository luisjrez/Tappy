import { fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import { Text } from 'react-native';

import type { AppEnvironment } from '@/config/environment';

import { HelpTopicRoute } from '../support/help-topic-screen';
import { HelpScreen } from './help-screen';
import { WelcomeScreen } from './welcome-screen';

const preview: AppEnvironment = {
  name: 'preview',
  apiUrl: 'https://api.example.test',
  label: 'Prueba',
  storybook: false,
};

const renderApp = (environment: AppEnvironment | null) =>
  renderRouter(
    {
      index: () => <WelcomeScreen environment={environment} />,
      'help/index': () => <HelpScreen />,
      'help/[topic]': HelpTopicRoute,
      login: () => <Text testID="login-route">login</Text>,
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

    expect(screen.getByTestId('welcome-logo')).toHaveProp('accessibilityLabel', 'Tappy');
    expect(screen.getByTestId('welcome-title')).toHaveTextContent('Cobra fácil. Sigue creciendo.');
    expect(screen.getByTestId('welcome-title')).toHaveProp('accessibilityRole', 'header');
    expect(screen.getByTestId('environment-badge-text')).toHaveTextContent(
      'Entorno de prueba · sin dinero real',
    );
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('names the demo instead of a development environment', async () => {
    await renderApp({
      name: 'demo',
      apiUrl: 'demo://tappy',
      label: 'Demostración',
      storybook: false,
    });

    expect(screen.getByTestId('environment-badge-text')).toHaveTextContent(
      'Demostración · datos simulados',
    );
  });

  it('still opens and warns when the embedded configuration is invalid', async () => {
    await renderApp(null);

    expect(screen.getByTestId('welcome-screen')).toBeOnTheScreen();
    expect(screen.getByTestId('environment-badge-text')).toHaveTextContent(
      'Configuración no válida',
    );
  });

  it('navigates to local help that only promises the QR channel', async () => {
    await renderApp(preview);

    await fireEvent.press(screen.getByTestId('welcome-help-button'));

    expect(await screen.findByTestId('help-title')).toHaveTextContent('¿Qué es CoDi?');
    expect(screen).toHavePathname('/help/codi');
    expect(screen.getByTestId('help-step-2')).toHaveTextContent(
      /Tu cliente escanea el QR desde la app de su banco\./,
    );
    expect(screen.getByTestId('help-topic')).not.toHaveTextContent(
      /enlace|celular de tu cliente|NFC/,
    );
  });

  it('tells what Tappy is in four optional cards that only promise the QR channel', async () => {
    await renderApp(preview);

    const questions = [
      '¿Qué es Tappy?',
      '¿En qué te ayudamos?',
      '¿Por qué confiar?',
      '¿Y después?',
    ];
    questions.forEach((question, index) => {
      const card = screen.getByTestId(`welcome-card-${index + 1}`);
      expect(within(card).getByText(question)).toBeOnTheScreen();
      expect(card).toHaveProp('accessibilityLabel', expect.stringContaining(`${index + 1} de 4`));
      expect(card).not.toHaveProp('accessibilityLabel', expect.stringContaining('..'));
    });
    expect(screen.getByTestId('welcome-card-2')).toHaveProp(
      'accessibilityLabel',
      expect.stringContaining('Cobra en segundos. Escribe'),
    );
    expect(screen.getByTestId('welcome-screen')).not.toHaveTextContent(
      /enlace|aviso al celular|Crear cuenta|NFC/,
    );
    expect(screen.getByTestId('welcome-login-button')).toBeOnTheScreen();
  });

  it('moves the page dots with the card the operator swipes to', async () => {
    await renderApp(preview);
    expect(screen.getByTestId('welcome-dot-1')).toHaveProp('accessibilityState', {
      selected: true,
    });

    await fireEvent(screen.getByTestId('welcome-cards'), 'momentumScrollEnd', {
      nativeEvent: {
        contentOffset: { x: 708, y: 0 },
        layoutMeasurement: { width: 354, height: 200 },
      },
    });

    expect(screen.getByTestId('welcome-dot-3')).toHaveProp('accessibilityState', {
      selected: true,
    });
    expect(screen.getByTestId('welcome-dot-1')).toHaveProp('accessibilityState', {
      selected: false,
    });
  });

  it('starts the operator sign in from the welcome', async () => {
    await renderApp(preview);

    await fireEvent.press(screen.getByTestId('welcome-login-button'));

    expect(await screen.findByTestId('login-route')).toBeOnTheScreen();
    expect(screen).toHavePathname('/login');
  });
});
