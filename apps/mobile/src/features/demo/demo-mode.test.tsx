import AsyncStorage from '@react-native-async-storage/async-storage';
import { render } from '@testing-library/react-native';
import { fireEvent, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { requestQrAttempt } from '@/api/attempts';
import { login } from '@/api/auth';
import { createSale, readSale } from '@/api/sales';
import { DEMO_API_URL } from '@/config/environment';
import { DEMO_EMAIL, DEMO_PASSWORD, demoServer } from '@/demo/demo-server';
import { LoginScreen } from '@/features/auth/login-screen';
import { ChargeDetailScreen } from '@/features/charge/charge-detail-screen';
import { HomeScreen } from '@/features/home/home-screen';
import { ProfileScreen } from '@/features/profile/profile-screen';
import { memorySessionStorage } from '@/test-utils/memory-session-storage';
import { renderApp } from '@/test-utils/render-app';

import { DemoFrame } from './demo-frame';

const demoLogin = async () => {
  const signedIn = await login(DEMO_API_URL, DEMO_EMAIL, DEMO_PASSWORD);
  if (!signedIn.ok) {
    throw new Error('demo sign in failed');
  }
  return signedIn.session;
};

const demoSession = async () => {
  const session = await demoLogin();
  const storage = memorySessionStorage(
    JSON.stringify({
      session: {
        accessToken: session.accessToken,
        accessExpiresAt: session.accessExpiresAt,
        refreshToken: session.refreshToken,
        refreshExpiresAt: session.refreshExpiresAt,
      },
      identity: {
        reference: 'demo-operator',
        email: DEMO_EMAIL,
        role: 'operator',
        status: 'active',
      },
    }),
  );
  return { token: session.accessToken, storage };
};

const waitingSale = async (token: string): Promise<string> => {
  const created = await createSale(
    DEMO_API_URL,
    token,
    { merchant_id: 'demo-merchant', amount_cents: 12550, concept: 'Pedido de demostración' },
    'demo-test-sale-key',
  );
  if (!created.ok) {
    throw new Error('demo sale failed');
  }
  await requestQrAttempt(DEMO_API_URL, token, created.sale.id, 'demo-test-attempt-key');
  return created.sale.id;
};

const phoneMetrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const InsetProbe = () => {
  const insets = useSafeAreaInsets();
  return <Text testID="inset-probe">{`${insets.top}/${insets.bottom}`}</Text>;
};

const Welcome = () => <Text testID="welcome-screen">Bienvenida</Text>;

const DemoLogin = () => (
  <LoginScreen apiUrl={DEMO_API_URL} guide={{ email: DEMO_EMAIL, password: DEMO_PASSWORD }} />
);

const openCharge = async (demo: boolean) => {
  const { token, storage } = await demoSession();
  const saleId = await waitingSale(token);
  await renderApp(
    { index: Welcome, 'charge/[saleId]': ChargeDetailScreen },
    { initialUrl: `/charge/${saleId}`, storage, apiUrl: DEMO_API_URL, demo },
  );
};

describe('demo mode', () => {
  beforeEach(async () => {
    demoServer.reset();
    await AsyncStorage.clear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('keeps a demo banner above the system navigation under every screen', async () => {
    await render(
      <SafeAreaProvider initialMetrics={phoneMetrics}>
        <DemoFrame>
          <InsetProbe />
        </DemoFrame>
      </SafeAreaProvider>,
    );

    expect(screen.getByTestId('demo-banner')).toHaveTextContent(
      'Modo demostración · datos simulados, sin dinero real',
    );
    expect(screen.getByTestId('demo-banner')).toHaveStyle({ paddingBottom: 38 });
    expect(screen.getByTestId('inset-probe')).toHaveTextContent('47/0');
  });

  it('lets the demo simulate the customer payment without touching the network', async () => {
    const network = jest.spyOn(global, 'fetch');
    await openCharge(true);

    await fireEvent.press(await screen.findByTestId('demo-simulate-payment'));

    expect(await screen.findByTestId('charge-received')).toHaveTextContent(/Pago recibido/);
    expect(screen.getByTestId('charge-received-simulated')).toHaveTextContent(
      'Pago simulado: no es dinero real.',
    );
    expect(screen.queryByTestId('demo-simulate-payment')).toBeNull();
    expect(screen.queryByTestId('charge-share-receipt')).toBeNull();
    expect(network).not.toHaveBeenCalled();
  });

  it('never offers the payment simulation outside the demo', async () => {
    await openCharge(false);

    expect(await screen.findByTestId('charge-qr')).toBeOnTheScreen();
    expect(screen.queryByTestId('demo-simulate-payment')).toBeNull();
  });

  it('guides the sign in with the published demo account', async () => {
    await renderApp(
      { index: DemoLogin, home: HomeScreen },
      { initialUrl: '/', storage: memorySessionStorage(), apiUrl: DEMO_API_URL, demo: true },
    );

    expect(screen.getByTestId('login-demo-guide')).toHaveTextContent(
      /cuenta de demostración.*No uses datos reales/,
    );
    expect(screen.queryByTestId('login-forgot')).toBeNull();
    await fireEvent.press(screen.getByTestId('login-submit'));

    expect(await screen.findByTestId('home-screen')).toBeOnTheScreen();
  });

  it('restarts the demo data, forgets its local charges and signs out', async () => {
    const { token, storage } = await demoSession();
    const saleId = await waitingSale(token);
    await AsyncStorage.multiSet([
      ['tappy.charge-recovery.demo.demo-operator', `{"activeSaleId":"${saleId}"}`],
      ['tappy.pending-sale.preview.ref-a', '{}'],
    ]);
    await renderApp(
      { index: Welcome, profile: ProfileScreen },
      { initialUrl: '/profile', storage, apiUrl: DEMO_API_URL, demo: true },
    );

    await fireEvent.press(await screen.findByTestId('profile-demo-reset'));

    expect(await screen.findByTestId('welcome-screen')).toBeOnTheScreen();
    expect(storage.value).toBeNull();
    expect(await AsyncStorage.getAllKeys()).toEqual(['tappy.pending-sale.preview.ref-a']);
    const fresh = await demoLogin();
    expect(await readSale(DEMO_API_URL, fresh.accessToken, saleId)).toMatchObject({
      ok: false,
      kind: 'not_found',
    });
  });

  it('offers no demo restart outside the demo', async () => {
    const { storage } = await demoSession();
    await renderApp(
      { index: Welcome, profile: ProfileScreen },
      { initialUrl: '/profile', storage, apiUrl: DEMO_API_URL, demo: false },
    );

    expect(await screen.findByTestId('profile-sign-out')).toBeOnTheScreen();
    expect(screen.queryByTestId('profile-demo-reset')).toBeNull();
  });
});
