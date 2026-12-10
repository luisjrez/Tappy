import { fireEvent, screen, within } from 'expo-router/testing-library';
import { Text } from 'react-native';

import { routeFetch } from '@/test-utils/fetch-routes';
import { renderApp, signedInStorage } from '@/test-utils/render-app';

import { filters } from './history-list';
import { HistoryScreen } from './history-screen';

const me = {
  status: 200,
  body: {
    reference: 'ref-a',
    email: 'operadora.a@tappy.example',
    role: 'operator',
    status: 'active',
  },
};

const row = (id: string, status: string, amount: number, createdAt: string) => ({
  id,
  merchant_id: 'm-1',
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
  created_at: createdAt,
});

const page = (items: unknown[], nextCursor: string | null) => ({
  status: 200,
  body: { items, next_cursor: nextCursor },
});

const openHistory = () =>
  renderApp(
    {
      index: () => null,
      history: HistoryScreen,
      'charge/[saleId]': () => <Text testID="charge-route">charge</Text>,
    },
    { initialUrl: '/history', storage: signedInStorage() },
  );

const historyRequests = (fetchSpy: jest.SpyInstance) =>
  fetchSpy.mock.calls
    .map(([url]) => new URL(String(url)))
    .filter((url) => url.pathname === '/sales');

const monthSummary = (start: string, days: [string, number][]) => ({
  status: 200,
  body: {
    merchant_id: 'm-1',
    period: 'month',
    start,
    end: start,
    timezone: 'America/Mexico_City',
    received_amount_cents: days.reduce((sum, [, cents]) => sum + cents, 0),
    currency: 'MXN',
    transfer_count: days.length,
    covered_sale_count: days.length,
    review_sale_count: 0,
    open_exception_count: 0,
    reception_dated_transfer_count: 0,
    days: days.map(([date, cents]) => ({
      date,
      received_amount_cents: cents,
      transfer_count: 1,
      covered_sale_count: 1,
    })),
  },
});

const onlyTheDate: Parameters<typeof jest.useFakeTimers>[0] = {
  doNotFake: [
    'hrtime',
    'nextTick',
    'performance',
    'queueMicrotask',
    'requestAnimationFrame',
    'cancelAnimationFrame',
    'requestIdleCallback',
    'cancelIdleCallback',
    'setImmediate',
    'clearImmediate',
    'setInterval',
    'clearInterval',
    'setTimeout',
    'clearTimeout',
  ],
};

const singleMerchant = {
  status: 200,
  body: [{ id: 'm-1', name: 'Panadería Aurora', members: [] }],
};

describe('history', () => {
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('loads the next page in contract order without duplicates and opens the right detail', async () => {
    const fetchSpy = routeFetch({
      'GET /auth/me': me,
      'GET /merchants': singleMerchant,
      'GET /sales': [
        page(
          [
            row('s3', 'paid', 30000, '2026-12-08T18:03:00Z'),
            row('s2', 'open', 12000, '2026-12-08T18:02:00Z'),
          ],
          'cursor-1',
        ),
        page(
          [
            row('s2', 'open', 12000, '2026-12-08T18:02:00Z'),
            row('s1', 'review', 9900, '2026-12-08T18:01:00Z'),
          ],
          null,
        ),
      ],
    });
    await openHistory();

    expect(await screen.findByTestId('history-row-s3')).toHaveTextContent(/\$300\.00/);
    await fireEvent.press(screen.getByTestId('history-load-more'));

    expect(await screen.findByTestId('history-row-s1')).toBeOnTheScreen();
    expect(screen.getAllByTestId(/^history-row-/).map((node) => node.props.testID)).toEqual([
      'history-row-s3',
      'history-row-s2',
      'history-row-s1',
    ]);
    expect(screen.queryByTestId('history-load-more')).toBeNull();
    const [first, second] = historyRequests(fetchSpy);
    expect(first.searchParams.get('merchant_id')).toBe('m-1');
    expect(first.searchParams.get('cursor')).toBeNull();
    expect(second.searchParams.get('cursor')).toBe('cursor-1');

    await fireEvent.press(screen.getByTestId('history-row-s1'));
    expect(await screen.findByTestId('charge-route')).toBeOnTheScreen();
    expect(screen).toHavePathname('/charge/s1');
  });

  it('restarts the list with the filter and tells an empty result apart from an error', async () => {
    const fetchSpy = routeFetch({
      'GET /auth/me': me,
      'GET /merchants': singleMerchant,
      'GET /sales': [
        page([row('s3', 'paid', 30000, '2026-12-08T18:03:00Z')], 'cursor-1'),
        page([], null),
      ],
    });
    await openHistory();
    expect(await screen.findByTestId('history-row-s3')).toBeOnTheScreen();

    await fireEvent(screen.getByTestId('history-filter'), 'selectionChange', {
      nativeEvent: { selection: 'review' },
    });

    expect(await screen.findByTestId('history-empty')).toHaveTextContent(/No hay cobros/);
    expect(screen.queryByTestId('history-row-s3')).toBeNull();
    expect(screen.queryByTestId('history-error')).toBeNull();
    const filtered = historyRequests(fetchSpy).at(-1);
    expect(filtered?.searchParams.get('status')).toBe('review');
    expect(filtered?.searchParams.get('cursor')).toBeNull();
  });

  it('shows a recoverable error that is not an empty list', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /merchants': singleMerchant,
      'GET /sales': ['offline', page([row('s3', 'paid', 30000, '2026-12-08T18:03:00Z')], null)],
    });
    await openHistory();

    expect(await screen.findByTestId('history-error')).toBeOnTheScreen();
    expect(screen.queryByTestId('history-empty')).toBeNull();
    await fireEvent.press(screen.getByTestId('history-retry'));

    expect(await screen.findByTestId('history-row-s3')).toBeOnTheScreen();
  });

  it('offers only the filters the API supports in one menu with a 48 point row', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /merchants': singleMerchant,
      'GET /sales': page([], null),
    });
    await openHistory();

    expect(await screen.findByTestId('history-filter')).toHaveProp('selection', 'all');
    expect(screen.getByTestId('history-filter-row')).toHaveStyle({ minHeight: 48 });
    expect(filters.map((option) => [option.label, option.status])).toEqual([
      ['Todos', null],
      ['Pendientes', 'open'],
      ['Pagados', 'paid'],
      ['En revisión', 'review'],
    ]);
    expect(screen.queryByTestId('history-search')).toBeNull();
  });

  it('groups the charges by business day and shows what each day received', async () => {
    jest.useFakeTimers({ ...onlyTheDate, now: new Date('2026-12-09T20:00:00Z') });
    const fetchSpy = routeFetch({
      'GET /auth/me': me,
      'GET /merchants': singleMerchant,
      'GET /sales': page(
        [
          row('s4', 'paid', 45000, '2026-12-09T16:42:00Z'),
          row('s3', 'open', 12000, '2026-12-09T15:00:00Z'),
          row('s2', 'paid', 24000, '2026-12-09T05:10:00Z'),
          row('s1', 'paid', 6000, '2026-11-30T19:45:00Z'),
        ],
        null,
      ),
      'GET /merchants/m-1/summary': [
        monthSummary('2026-12-01', [
          ['2026-12-08', 30000],
          ['2026-12-09', 75000],
        ]),
        monthSummary('2026-11-01', [['2026-11-30', 6000]]),
      ],
    });
    await openHistory();

    expect(await screen.findByTestId('history-day-received-2026-12-09')).toHaveTextContent(
      '$750.00 recibidos',
    );
    expect(screen.getByTestId('history-day-2026-12-09')).toHaveTextContent(/^Hoy/);
    expect(screen.getByTestId('history-day-2026-12-08')).toHaveTextContent(/^Ayer/);
    expect(screen.getByTestId('history-day-received-2026-12-08')).toHaveTextContent(
      '$300.00 recibidos',
    );
    expect(await screen.findByTestId('history-day-received-2026-11-30')).toHaveTextContent(
      '$60.00 recibidos',
    );
    expect(screen.getByTestId('history-day-2026-11-30')).toHaveTextContent(
      /^Lunes 30 de noviembre/,
    );
    expect(
      within(screen.getByTestId('history-day-2026-12-09'))
        .getAllByTestId(/^history-row-/)
        .map((node) => node.props.testID),
    ).toEqual(['history-row-s4', 'history-row-s3']);
    const months = fetchSpy.mock.calls
      .map(([url]) => new URL(String(url)))
      .filter((url) => url.pathname === '/merchants/m-1/summary')
      .map((url) => [url.searchParams.get('period'), url.searchParams.get('date')]);
    expect(months).toEqual([
      ['month', '2026-12-01'],
      ['month', '2026-11-01'],
    ]);
  });

  it('leaves a day without a total when its summary cannot load', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /merchants': singleMerchant,
      'GET /sales': page([row('s1', 'paid', 6000, '2026-11-30T19:45:00Z')], null),
      'GET /merchants/m-1/summary': 'offline',
    });
    await openHistory();

    expect(await screen.findByTestId('history-row-s1')).toBeOnTheScreen();
    expect(screen.queryByTestId('history-day-received-2026-11-30')).toBeNull();
  });
});
