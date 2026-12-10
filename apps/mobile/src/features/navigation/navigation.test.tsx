import { fireEvent, screen, waitFor } from 'expo-router/testing-library';
import { Platform, Text } from 'react-native';

import { HistoryScreen } from '@/features/history/history-screen';
import { HomeScreen } from '@/features/home/home-screen';
import { SummaryScreen } from '@/features/summary/summary-screen';
import { SupportScreen } from '@/features/support/support-screen';
import { type FetchRoutes, routeFetch } from '@/test-utils/fetch-routes';
import { renderApp, signedInStorage } from '@/test-utils/render-app';

import { TabsLayout } from './tabs-layout';

const me = {
  status: 200,
  body: {
    reference: 'ref-a',
    email: 'operadora.a@tappy.example',
    role: 'operator',
    status: 'active',
  },
};

const merchants = (...names: [string, string][]) => ({
  status: 200,
  body: names.map(([id, name]) => ({ id, name, members: [] })),
});

const receiver = {
  status: 200,
  body: {
    beneficiary_name: 'Panadería Aurora SA de CV',
    masked_account: '**************4821',
    enabled: true,
    can_issue: true,
    blocked_reason: null,
  },
};

const daily = (merchantId: string, received: number) => ({
  status: 200,
  body: {
    merchant_id: merchantId,
    period: 'day',
    start: '2026-12-08',
    end: '2026-12-08',
    timezone: 'America/Mexico_City',
    received_amount_cents: received,
    currency: 'MXN',
    transfer_count: received > 0 ? 2 : 0,
    covered_sale_count: received > 0 ? 2 : 0,
    review_sale_count: 0,
    open_exception_count: 0,
    reception_dated_transfer_count: 0,
    days: [],
  },
});

const sale = (id: string, merchantId: string, status: string, amount: number) => ({
  id,
  merchant_id: merchantId,
  reference: `REF${id.toUpperCase()}`,
  amount_cents: amount,
  currency: 'MXN',
  concept: `Venta ${id}`,
  status,
  covered: status === 'paid',
  confirmed_amount_cents: status === 'paid' ? amount : 0,
  attempt_count: 1,
  beneficiary_name: 'Panadería Aurora SA de CV',
  masked_account: '**************4821',
  created_at: '2026-12-08T18:00:00Z',
});

const page = (items: unknown[], nextCursor: string | null = null) => ({
  status: 200,
  body: { items, next_cursor: nextCursor },
});

const openApp = (routes: FetchRoutes) => {
  const fetchSpy = routeFetch({ 'GET /auth/me': me, ...routes });
  const rendered = renderApp(
    {
      index: () => null,
      '(tabs)/_layout': TabsLayout,
      '(tabs)/home': HomeScreen,
      '(tabs)/history': HistoryScreen,
      '(tabs)/summary': SummaryScreen,
      '(tabs)/support': SupportScreen,
      'charge/new': () => <Text testID="new-charge-route">new</Text>,
      'charge/[saleId]': () => <Text testID="charge-route">charge</Text>,
    },
    { initialUrl: '/home', storage: signedInStorage() },
  );
  return { fetchSpy, rendered };
};

const requestsTo = (fetchSpy: jest.SpyInstance, pathname: string) =>
  fetchSpy.mock.calls
    .map(([url, init]) => ({ url: new URL(String(url)), method: init?.method ?? 'GET' }))
    .filter((request) => request.url.pathname === pathname);

describe('home and daily navigation', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('shows the Tappy logo instead of a title and keeps tab labels and initials inside their frames', async () => {
    const { rendered } = openApp({
      'GET /merchants': merchants(['m-1', 'Panadería Aurora']),
      'GET /merchants/m-1/receiver': receiver,
      'GET /merchants/m-1/summary': daily('m-1', 0),
      'GET /sales': page([]),
    });
    await rendered;

    expect(await screen.findByTestId('home-logo')).toHaveProp('accessibilityLabel', 'Tappy');
    expect(screen.queryByTestId('screen-title')).toBeNull();
    expect(screen.getByTestId('home-band')).toHaveStyle({ backgroundColor: '#185C46' });
    expect(screen.getByTestId('tab-label-Inicio')).toHaveStyle({ fontSize: 13 });
    expect(screen.getByTestId('tab-home')).toHaveProp('accessibilityState', { selected: true });
    expect(screen.getByTestId('home-profile-initials')).toHaveProp('maxFontSizeMultiplier', 1.5);
    expect(screen.getByTestId('tab-label-Historial')).toHaveProp('maxFontSizeMultiplier', 1);
  });

  it('lets Android tab labels grow with large text because its tab bar has room for them', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const { rendered } = openApp({
      'GET /merchants': merchants(['m-1', 'Panadería Aurora']),
      'GET /merchants/m-1/receiver': receiver,
      'GET /merchants/m-1/summary': daily('m-1', 0),
      'GET /sales': page([]),
    });
    await rendered;

    expect(await screen.findByTestId('tab-label-Historial')).toHaveProp(
      'maxFontSizeMultiplier',
      1.3,
    );
  });

  it('shows received today from the daily summary and recent charges as a partial list', async () => {
    const { fetchSpy, rendered } = openApp({
      'GET /merchants': merchants(['m-1', 'Panadería Aurora']),
      'GET /merchants/m-1/receiver': receiver,
      'GET /merchants/m-1/summary': daily('m-1', 54500),
      'GET /sales': page(
        [sale('s2', 'm-1', 'open', 12000), sale('s1', 'm-1', 'paid', 30000)],
        'c-1',
      ),
    });
    await rendered;

    expect(await screen.findByTestId('home-today-received')).toHaveTextContent('$545.00');
    expect(screen.getByTestId('home-today-transfers')).toHaveTextContent(/^2 pagos recibidos · /);
    expect(screen.getByTestId('home-today-transfers')).toHaveProp(
      'accessibilityLabel',
      expect.stringMatching(/^2 pagos recibidos, actualizado a las /),
    );
    expect(await screen.findByTestId('home-recent-s2')).toBeOnTheScreen();
    expect(screen.getByTestId('home-recent-title')).toHaveTextContent('Últimas operaciones');
    const [summaryRequest] = requestsTo(fetchSpy, '/merchants/m-1/summary');
    expect(summaryRequest.url.searchParams.get('period')).toBe('day');
    expect(summaryRequest.url.searchParams.get('date')).toBeNull();
    const recentRequest = requestsTo(fetchSpy, '/sales').find(
      (request) => request.url.searchParams.get('status') === null,
    );
    expect(recentRequest?.url.searchParams.get('merchant_id')).toBe('m-1');
    expect(recentRequest?.url.searchParams.get('limit')).toBe('3');

    await fireEvent.press(screen.getByTestId('home-recent-s2'));
    expect(await screen.findByTestId('charge-route')).toBeOnTheScreen();
  });

  it('opens the whole history from the recent charges', async () => {
    const { rendered } = openApp({
      'GET /merchants': merchants(['m-1', 'Panadería Aurora']),
      'GET /merchants/m-1/receiver': receiver,
      'GET /merchants/m-1/summary': daily('m-1', 0),
      'GET /sales': page([sale('s2', 'm-1', 'paid', 12000)]),
    });
    await rendered;

    await fireEvent.press(await screen.findByTestId('home-recent-all'));

    expect(await screen.findByTestId('history-filter')).toHaveProp('selection', 'all');
  });

  it('counts the pending charges on Home and opens History showing only them', async () => {
    const { fetchSpy, rendered } = openApp({
      'GET /merchants': merchants(['m-1', 'Panadería Aurora']),
      'GET /merchants/m-1/receiver': receiver,
      'GET /merchants/m-1/summary': daily('m-1', 0),
      'GET /sales': page([sale('s3', 'm-1', 'open', 5000), sale('s2', 'm-1', 'open', 12000)]),
    });
    await rendered;

    expect(await screen.findByTestId('merchant-name')).toHaveTextContent('Panadería Aurora');
    expect(await screen.findByTestId('home-pending-count')).toHaveTextContent('2');
    const pendingRequest = requestsTo(fetchSpy, '/sales').find(
      (request) => request.url.searchParams.get('status') === 'open',
    );
    expect(pendingRequest?.url.searchParams.get('merchant_id')).toBe('m-1');

    await fireEvent.press(screen.getByTestId('home-pending'));

    expect(await screen.findByTestId('history-filter')).toHaveProp('selection', 'open');
  });

  it('says there are more pending charges than it counted', async () => {
    const { rendered } = openApp({
      'GET /merchants': merchants(['m-1', 'Panadería Aurora']),
      'GET /merchants/m-1/receiver': receiver,
      'GET /merchants/m-1/summary': daily('m-1', 0),
      'GET /sales': page([sale('s2', 'm-1', 'open', 12000)], 'c-1'),
    });
    await rendered;

    expect(await screen.findByTestId('home-pending-count')).toHaveTextContent('1+');
  });

  it('keeps each home section independent when one of them fails or is empty', async () => {
    const { rendered } = openApp({
      'GET /merchants': merchants(['m-1', 'Panadería Aurora']),
      'GET /merchants/m-1/receiver': receiver,
      'GET /merchants/m-1/summary': ['offline', daily('m-1', 0)],
      'GET /sales': page([]),
    });
    await rendered;

    expect(await screen.findByTestId('home-today-error')).toBeOnTheScreen();
    expect(await screen.findByTestId('home-recent-empty')).toHaveTextContent(/Aún no hay cobros/);
    expect(screen.getByTestId('home-new-charge')).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('home-today-retry'));

    expect(await screen.findByTestId('home-today-received')).toHaveTextContent('$0.00');
  });

  it('keeps the chosen merchant across tabs without creating or cancelling charges', async () => {
    const { fetchSpy, rendered } = openApp({
      'GET /merchants': merchants(['m-1', 'Panadería Aurora'], ['m-2', 'Café Centro']),
      'GET /merchants/m-2/receiver': receiver,
      'GET /merchants/m-2/summary': daily('m-2', 10000),
      'GET /sales': page([sale('s9', 'm-2', 'open', 10000)]),
    });
    await rendered;

    await fireEvent.press(await screen.findByTestId('merchant-option-m-2'));
    expect(await screen.findByTestId('home-today-received')).toHaveTextContent('$100.00');

    await fireEvent.press(screen.getByTestId('tab-history'));
    expect(await screen.findByTestId('history-row-s9')).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('tab-summary'));
    expect(await screen.findByTestId('summary-received')).toHaveTextContent('$100.00');

    await fireEvent.press(screen.getByTestId('tab-support'));
    expect(await screen.findByTestId('support-screen')).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('tab-home'));
    expect(await screen.findByTestId('merchant-name')).toHaveTextContent('Café Centro');

    await waitFor(() => {
      expect(requestsTo(fetchSpy, '/sales').every((request) => request.method === 'GET')).toBe(
        true,
      );
    });
    expect(
      requestsTo(fetchSpy, '/sales').map((request) => request.url.searchParams.get('merchant_id')),
    ).not.toContain('m-1');
  });

  it('asks to choose a merchant in Home before showing history for several merchants', async () => {
    const { rendered } = openApp({
      'GET /merchants': merchants(['m-1', 'Panadería Aurora'], ['m-2', 'Café Centro']),
    });
    await rendered;

    await fireEvent.press(await screen.findByTestId('tab-history'));

    expect(await screen.findByTestId('merchant-required')).toHaveTextContent(/Elige un comercio/);
    await fireEvent.press(screen.getByTestId('merchant-required-home'));
    expect(await screen.findByTestId('merchant-choose')).toBeOnTheScreen();
  });
});
