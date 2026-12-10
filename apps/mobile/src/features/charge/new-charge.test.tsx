import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, screen } from 'expo-router/testing-library';
import { TextInput } from 'react-native';

import { HomeScreen } from '@/features/home/home-screen';
import { routeFetch } from '@/test-utils/fetch-routes';
import { renderApp, signedInStorage } from '@/test-utils/render-app';

import { ChargeDetailScreen } from './charge-detail-screen';
import { NewChargeScreen } from './new-charge-screen';

const me = {
  status: 200,
  body: {
    reference: 'ref-a',
    email: 'operadora.a@tappy.example',
    role: 'operator',
    status: 'active',
  },
};
const merchants = { status: 200, body: [{ id: 'm-1', name: 'Panadería Aurora', members: [] }] };
const receiver = (canIssue = true) => ({
  status: 200,
  body: {
    beneficiary_name: 'Panadería Aurora SA de CV',
    masked_account: '**************4821',
    enabled: canIssue,
    can_issue: canIssue,
    blocked_reason: null,
  },
});
const sale = {
  id: 'sale-1',
  merchant_id: 'm-1',
  reference: 'K7Q2M9X4TB',
  amount_cents: 30010,
  currency: 'MXN',
  concept: 'Pedido de pan',
  status: 'open',
  beneficiary_name: 'Panadería Aurora SA de CV',
  masked_account: '**************4821',
  created_at: '2026-12-08T18:00:00Z',
  attempts: [],
  confirmed_amount_cents: 0,
  covered: false,
  transfers: [],
  exceptions: [],
};

const pendingKey = 'tappy.pending-sale.test.ref-a';

const openApp = (initialUrl = '/home') =>
  renderApp(
    {
      index: () => null,
      home: HomeScreen,
      'charge/new': NewChargeScreen,
      'charge/[saleId]': ChargeDetailScreen,
    },
    { initialUrl, storage: signedInStorage() },
  );

const captureAndReview = async (amount: string, concept = '') => {
  await fireEvent.press(await screen.findByTestId('home-new-charge'));
  await fireEvent.changeText(await screen.findByTestId('charge-amount'), amount);
  await fireEvent.changeText(screen.getByTestId('charge-concept'), concept);
  await fireEvent.press(screen.getByTestId('charge-review'));
};

const requestOf = (fetchSpy: jest.SpyInstance, path: string) =>
  fetchSpy.mock.calls.filter(([url]) => String(url).endsWith(path));

describe('new charge', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('sends exact centavos and the cleaned concept after reviewing amount and receiver', async () => {
    const fetchSpy = routeFetch({
      'GET /auth/me': me,
      'GET /merchants': merchants,
      'GET /merchants/m-1/receiver': receiver(),
      'POST /sales': { status: 201, body: sale },
      'GET /sales/sale-1': { status: 200, body: sale },
    });
    await openApp();

    await captureAndReview('300.10', '  Pedido   de pan ');

    expect(await screen.findByTestId('review-amount')).toHaveTextContent('$300.10');
    expect(screen.getByTestId('review-concept')).toHaveTextContent('Pedido de pan');
    expect(screen.getByTestId('review-beneficiary')).toHaveTextContent('Panadería Aurora SA de CV');
    expect(screen.getByTestId('review-account')).toHaveTextContent('···· 4821');

    await fireEvent.press(screen.getByTestId('charge-confirm'));

    expect(await screen.findByTestId('charge-reference')).toHaveTextContent('K7Q2M9X4TB');
    const [, init] = requestOf(fetchSpy, '/sales')[0];
    expect(JSON.parse(String(init?.body))).toEqual({
      merchant_id: 'm-1',
      amount_cents: 30010,
      concept: 'Pedido de pan',
    });
    expect(new Headers(init?.headers).get('Idempotency-Key')).toMatch(/^[A-Za-z0-9_-]{8,128}$/);
    expect(await AsyncStorage.getItem(pendingKey)).toBeNull();
  });

  it.each([
    ['0', 'El monto debe ser mayor a cero.'],
    ['-5', 'Escribe el monto con hasta dos decimales, por ejemplo 300.10.'],
    ['1.234', 'Escribe el monto con hasta dos decimales, por ejemplo 300.10.'],
    ['1000000.01', 'El monto máximo es $1,000,000.00.'],
  ])('explains why %s is not a valid amount and keeps it', async (amount, message) => {
    const fetchSpy = routeFetch({
      'GET /auth/me': me,
      'GET /merchants': merchants,
      'GET /merchants/m-1/receiver': receiver(),
    });
    await openApp();

    await captureAndReview(amount);

    expect(await screen.findByTestId('charge-amount-error')).toHaveTextContent(message);
    expect(screen.getByTestId('charge-amount')).toHaveProp('value', amount);
    expect(requestOf(fetchSpy, '/sales')).toHaveLength(0);
  });

  it('goes from the amount to the concept and to the review with the keyboard', async () => {
    const focus = jest.spyOn(TextInput.prototype, 'focus');
    routeFetch({
      'GET /auth/me': me,
      'GET /merchants': merchants,
      'GET /merchants/m-1/receiver': receiver(),
    });
    await openApp();
    await fireEvent.press(await screen.findByTestId('home-new-charge'));
    await fireEvent.changeText(await screen.findByTestId('charge-amount'), '300.10');

    await fireEvent(screen.getByTestId('charge-amount'), 'submitEditing');
    await fireEvent(screen.getByTestId('charge-concept'), 'submitEditing');

    expect(focus.mock.contexts.map((input) => input.props.testID)).toEqual(['charge-concept']);
    expect(await screen.findByTestId('review-amount')).toHaveTextContent('$300.10');
  });

  it('captures the amount with the Pen keypad and names the charge on its button', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /merchants': merchants,
      'GET /merchants/m-1/receiver': receiver(),
    });
    await openApp();
    await fireEvent.press(await screen.findByTestId('home-new-charge'));

    for (const key of ['3', '0', '0', 'dot', '1', '0', '5', 'delete']) {
      await fireEvent.press(screen.getByTestId(`charge-key-${key}`));
    }

    expect(screen.getByTestId('charge-amount')).toHaveProp('value', '300.1');
    expect(screen.getByTestId('charge-review')).toHaveTextContent('Cobrar $300.10');
    await fireEvent.press(screen.getByTestId('charge-review'));
    expect(await screen.findByTestId('review-amount')).toHaveTextContent('$300.10');
  });

  it('lays out the capture like the Pen and closes back to Home', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /merchants': merchants,
      'GET /merchants/m-1/receiver': receiver(),
    });
    await openApp();
    await fireEvent.press(await screen.findByTestId('home-new-charge'));

    expect(screen.getByTestId('charge-capture-title')).toHaveTextContent('Nuevo cobro');
    expect(screen.getByTestId('charge-amount')).toHaveStyle({ fontSize: 80 });
    expect(screen.getByTestId('charge-amount')).toHaveProp('showSoftInputOnFocus', false);
    expect(screen.getByTestId('charge-keypad')).toHaveStyle({ backgroundColor: '#D9DED8' });
    expect(screen.getByTestId('charge-review')).toHaveTextContent('Cobrar');
    expect(screen.getByTestId('charge-review')).toBeDisabled();

    await fireEvent.press(screen.getByTestId('charge-close'));

    expect(screen).toHavePathname('/home');
  });

  it('rejects a concept longer than 40 characters', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /merchants': merchants,
      'GET /merchants/m-1/receiver': receiver(),
    });
    await openApp();

    await captureAndReview('10', 'a'.repeat(41));

    expect(await screen.findByTestId('charge-concept-error')).toHaveTextContent(
      'El concepto puede tener hasta 40 caracteres.',
    );
  });

  it('repeats the same request after a lost answer and gets a single sale', async () => {
    const fetchSpy = routeFetch({
      'GET /auth/me': me,
      'GET /merchants': merchants,
      'GET /merchants/m-1/receiver': receiver(),
      'POST /sales': ['offline', { status: 200, body: sale }],
      'GET /sales/sale-1': { status: 200, body: sale },
    });
    await openApp();
    await captureAndReview('300.10', 'Pedido de pan');

    await fireEvent.press(await screen.findByTestId('charge-confirm'));

    expect(await screen.findByTestId('charge-uncertain')).toHaveTextContent(
      /No sabemos si el cobro se creó/,
    );
    expect(await AsyncStorage.getItem(pendingKey)).not.toBeNull();

    await fireEvent.press(screen.getByTestId('charge-retry'));

    expect(await screen.findByTestId('charge-reference')).toHaveTextContent('K7Q2M9X4TB');
    const [first, second] = requestOf(fetchSpy, '/sales');
    expect(second[1]?.body).toBe(first[1]?.body);
    expect(new Headers(second[1]?.headers).get('Idempotency-Key')).toBe(
      new Headers(first[1]?.headers).get('Idempotency-Key'),
    );
  });

  it('offers to resume a request left pending by a previous run', async () => {
    await AsyncStorage.setItem(
      pendingKey,
      JSON.stringify({
        idempotencyKey: 'key-from-before-1',
        body: { merchant_id: 'm-1', amount_cents: 30010, concept: 'Pedido de pan' },
      }),
    );
    const fetchSpy = routeFetch({
      'GET /auth/me': me,
      'GET /merchants': merchants,
      'GET /merchants/m-1/receiver': receiver(),
      'POST /sales': { status: 200, body: sale },
      'GET /sales/sale-1': { status: 200, body: sale },
    });
    await openApp();

    expect(await screen.findByTestId('pending-sale-banner')).toHaveTextContent(/\$300\.10/);
    await fireEvent.press(screen.getByTestId('pending-sale-resume'));
    await fireEvent.press(await screen.findByTestId('charge-retry'));

    expect(await screen.findByTestId('charge-reference')).toHaveTextContent('K7Q2M9X4TB');
    const [, init] = requestOf(fetchSpy, '/sales')[0];
    expect(new Headers(init?.headers).get('Idempotency-Key')).toBe('key-from-before-1');
  });

  it('does not retry under a new key after a conflict', async () => {
    const fetchSpy = routeFetch({
      'GET /auth/me': me,
      'GET /merchants': merchants,
      'GET /merchants/m-1/receiver': receiver(),
      'POST /sales': { status: 409, body: { detail: 'conflict' } },
    });
    await openApp();
    await captureAndReview('300.10');

    await fireEvent.press(await screen.findByTestId('charge-confirm'));

    expect(await screen.findByTestId('charge-conflict')).toHaveTextContent(/No se creó el cobro/);
    expect(screen.queryByTestId('charge-retry')).toBeNull();
    expect(requestOf(fetchSpy, '/sales')).toHaveLength(1);
  });

  it('creates one sale when confirm is tapped twice', async () => {
    const fetchSpy = routeFetch({
      'GET /auth/me': me,
      'GET /merchants': merchants,
      'GET /merchants/m-1/receiver': receiver(),
      'POST /sales': { status: 201, body: sale },
      'GET /sales/sale-1': { status: 200, body: sale },
    });
    await openApp();
    await captureAndReview('300.10');

    const confirm = await screen.findByTestId('charge-confirm');
    await fireEvent.press(confirm);
    await fireEvent.press(confirm);

    expect(await screen.findByTestId('charge-reference')).toBeOnTheScreen();
    expect(requestOf(fetchSpy, '/sales')).toHaveLength(1);
  });

  it('does not offer a new charge while the receiver cannot issue', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /merchants': merchants,
      'GET /merchants/m-1/receiver': receiver(false),
    });
    await openApp();

    expect(await screen.findByTestId('receiver-status')).toBeOnTheScreen();
    expect(screen.queryByTestId('home-new-charge')).toBeNull();
  });
});
