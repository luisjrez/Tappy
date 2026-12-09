import { fireEvent, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import { routeFetch } from '@/test-utils/fetch-routes';
import { renderApp, signedInStorage } from '@/test-utils/render-app';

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

const singleMerchant = {
  status: 200,
  body: [{ id: 'm-1', name: 'Panadería Aurora', members: [] }],
};

describe('history', () => {
  afterEach(() => {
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

    await fireEvent.press(screen.getByTestId('history-filter-review'));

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

  it('offers only the filters the API supports', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /merchants': singleMerchant,
      'GET /sales': page([], null),
    });
    await openHistory();

    expect(await screen.findByTestId('history-filter-all')).toBeOnTheScreen();
    expect(screen.getAllByTestId(/^history-filter-/).map((node) => node.props.testID)).toEqual([
      'history-filter-all',
      'history-filter-open',
      'history-filter-paid',
      'history-filter-review',
    ]);
    expect(screen.queryByTestId('history-search')).toBeNull();
  });

  it('gives every filter a touch target of at least 48 points', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /merchants': singleMerchant,
      'GET /sales': page([], null),
    });
    await openHistory();

    await screen.findByTestId('history-filter-all');
    for (const chip of screen.getAllByTestId(/^history-filter-/)) {
      expect(chip).toHaveStyle({ minHeight: 48 });
    }
  });
});
