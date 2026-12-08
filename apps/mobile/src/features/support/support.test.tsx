import { fireEvent, screen } from 'expo-router/testing-library';
import { Linking } from 'react-native';

import { routeFetch } from '@/test-utils/fetch-routes';
import { renderApp, signedInStorage } from '@/test-utils/render-app';

import { SupportScreen } from './support-screen';

const me = {
  status: 200,
  body: {
    reference: 'ref-a',
    email: 'operadora.a@tappy.example',
    role: 'operator',
    status: 'active',
  },
};

const openSupport = () =>
  renderApp(
    { index: () => null, support: SupportScreen },
    { initialUrl: '/support', storage: signedInStorage() },
  );

const topics: [string, RegExp][] = [
  ['codi', /Banco de México.*No todos los bancos/s],
  ['money', /directo a la cuenta del comercio.*Tappy no guarda tu dinero/s],
  ['received', /Pago recibido.*confirma el banco/s],
  ['pending', /Pendiente.*no es dinero recibido/s],
  ['rejected', /rechazó.*cobro nuevo/s],
  ['offline', /sin conexión.*Tienes un cobro en curso/s],
];

describe('support', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each(topics)(
    'explains the %s topic from local text without asking the API',
    async (key, text) => {
      const fetchSpy = routeFetch({ 'GET /auth/me': me });
      await openSupport();

      await fireEvent.press(await screen.findByTestId(`support-topic-${key}`));

      expect(screen.getByTestId(`support-answer-${key}`)).toHaveTextContent(text);
      expect(screen.getByTestId(`support-topic-${key}`).props.accessibilityState).toMatchObject({
        expanded: true,
      });
      expect(fetchSpy.mock.calls.map(([url]) => new URL(String(url)).pathname)).toEqual([
        '/auth/me',
      ]);
    },
  );

  it('does not invent a support channel while none is approved', async () => {
    routeFetch({ 'GET /auth/me': me });
    const openURL = jest.spyOn(Linking, 'openURL');
    await openSupport();

    expect(await screen.findByTestId('support-contact-pending')).toHaveTextContent(
      /administrador de tu comercio/,
    );
    expect(screen.queryByText(/@|wa\.me|http/)).toBeNull();
    expect(openURL).not.toHaveBeenCalled();
  });
});
