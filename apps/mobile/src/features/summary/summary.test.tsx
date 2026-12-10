import { Text } from 'react-native';
import { act, fireEvent, screen, within } from 'expo-router/testing-library';

import { routeFetch } from '@/test-utils/fetch-routes';
import { renderApp, signedInStorage } from '@/test-utils/render-app';

import { SummaryScreen } from './summary-screen';

const me = {
  status: 200,
  body: {
    reference: 'ref-a',
    email: 'operadora.a@tappy.example',
    role: 'operator',
    status: 'active',
  },
};

type Totals = { received: number; transfers: number; covered: number };

const summary = (
  period: string,
  start: string,
  end: string,
  totals: Totals,
  days: { date: string; received: number }[] = [],
  extra: Record<string, number> = {},
) => ({
  status: 200,
  body: {
    merchant_id: 'm-1',
    period,
    start,
    end,
    timezone: 'America/Mexico_City',
    received_amount_cents: totals.received,
    currency: 'MXN',
    transfer_count: totals.transfers,
    covered_sale_count: totals.covered,
    review_sale_count: extra.review ?? 0,
    open_exception_count: extra.exceptions ?? 0,
    reception_dated_transfer_count: extra.receptionDated ?? 0,
    days: days.map((day) => ({
      date: day.date,
      received_amount_cents: day.received,
      transfer_count: day.received > 0 ? 1 : 0,
      covered_sale_count: day.received > 0 ? 1 : 0,
    })),
  },
});

const ChargeStub = () => <Text testID="charge-stub">Nuevo cobro</Text>;

const openSummary = () =>
  renderApp(
    { index: () => null, summary: SummaryScreen },
    { initialUrl: '/summary', storage: signedInStorage() },
  );

const summaryRequests = (fetchSpy: jest.SpyInstance) =>
  fetchSpy.mock.calls
    .map(([url]) => new URL(String(url)))
    .filter((url) => url.pathname === '/merchants/m-1/summary');

const singleMerchant = {
  status: 200,
  body: [{ id: 'm-1', name: 'Panadería Aurora', members: [] }],
};

describe('summary', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('shows what the API reports for today without computing the date on the device', async () => {
    const fetchSpy = routeFetch({
      'GET /auth/me': me,
      'GET /merchants': singleMerchant,
      'GET /merchants/m-1/summary': summary(
        'day',
        '2026-12-07',
        '2026-12-07',
        { received: 45000, transfers: 3, covered: 2 },
        [{ date: '2026-12-07', received: 45000 }],
        { review: 1, exceptions: 1 },
      ),
    });
    await openSummary();

    expect(await screen.findByTestId('summary-received')).toHaveTextContent('$450.00');
    expect(screen.getByTestId('summary-transfers')).toHaveTextContent('3 transferencias');
    expect(screen.getByTestId('summary-covered')).toHaveTextContent('2 ventas cubiertas');
    expect(screen.getByTestId('summary-attention')).toHaveTextContent(
      '1 venta en revisión · 1 incidencia abierta',
    );
    expect(screen.getByTestId('summary-period')).toHaveTextContent('hoy, 7 dic');
    expect(screen.getByTestId('summary-timezone')).toHaveTextContent(/Ciudad de México/);
    const band = within(screen.getByTestId('summary-band'));
    expect(band.getByTestId('summary-period-day')).toBeOnTheScreen();
    expect(band.getByTestId('summary-received')).toBeOnTheScreen();
    expect(band.getByTestId('summary-transfers')).toBeOnTheScreen();
    expect(band.queryByTestId('summary-covered')).toBeNull();
    const [first] = summaryRequests(fetchSpy);
    expect(first.searchParams.get('period')).toBe('day');
    expect(first.searchParams.get('date')).toBeNull();
  });

  it('switches to the Monday to Sunday week and lists each day as text', async () => {
    const fetchSpy = routeFetch({
      'GET /auth/me': me,
      'GET /merchants': singleMerchant,
      'GET /merchants/m-1/summary': [
        summary('day', '2026-12-07', '2026-12-07', { received: 0, transfers: 0, covered: 0 }),
        summary('week', '2026-12-07', '2026-12-13', { received: 75000, transfers: 4, covered: 4 }, [
          { date: '2026-12-07', received: 45000 },
          { date: '2026-12-08', received: 30000 },
          { date: '2026-12-09', received: 0 },
        ]),
      ],
    });
    await openSummary();
    await screen.findByTestId('summary-received');

    await fireEvent.press(screen.getByTestId('summary-period-week'));

    expect(await screen.findByTestId('summary-period')).toHaveTextContent(
      'Del 7 al 13 de diciembre',
    );
    expect(screen.getByTestId('summary-received')).toHaveTextContent('$750.00');
    expect(screen.getByTestId('summary-day-2026-12-08')).toHaveTextContent(/martes 8.*\$300\.00/);
    expect(screen.getByTestId('summary-day-2026-12-09')).toHaveTextContent(/\$0\.00/);
    expect(summaryRequests(fetchSpy).at(-1)?.searchParams.get('period')).toBe('week');
  });

  it('moves to the previous period from the dates the server returned', async () => {
    const fetchSpy = routeFetch({
      'GET /auth/me': me,
      'GET /merchants': singleMerchant,
      'GET /merchants/m-1/summary': [
        summary('month', '2026-12-01', '2026-12-31', { received: 0, transfers: 0, covered: 0 }),
        summary('month', '2026-11-01', '2026-11-30', {
          received: 120000,
          transfers: 5,
          covered: 5,
        }),
      ],
    });
    await renderApp(
      { index: () => null, summary: SummaryScreen },
      { initialUrl: '/summary?period=month', storage: signedInStorage() },
    );
    expect(await screen.findByTestId('summary-period')).toHaveTextContent('diciembre de 2026');

    await fireEvent.press(screen.getByTestId('summary-previous'));

    expect(await screen.findByText('noviembre de 2026')).toBeOnTheScreen();
    expect(summaryRequests(fetchSpy).at(-1)?.searchParams.get('date')).toBe('2026-11-30');
  });

  it('tells when some transfers are dated by their reception time', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /merchants': singleMerchant,
      'GET /merchants/m-1/summary': summary(
        'day',
        '2026-12-07',
        '2026-12-07',
        { received: 30000, transfers: 1, covered: 1 },
        [],
        { receptionDated: 1 },
      ),
    });
    await openSummary();

    expect(await screen.findByTestId('summary-reception-dated')).toHaveTextContent(
      /1 transferencia fechada por la hora de recepción/,
    );
  });

  it('reflects a late correction of the period when the operator refreshes', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /merchants': singleMerchant,
      'GET /merchants/m-1/summary': [
        summary('day', '2026-12-07', '2026-12-07', { received: 30000, transfers: 1, covered: 1 }),
        summary(
          'day',
          '2026-12-07',
          '2026-12-07',
          { received: 30000, transfers: 1, covered: 0 },
          [],
          { review: 1 },
        ),
      ],
    });
    await openSummary();
    expect(await screen.findByTestId('summary-covered')).toHaveTextContent('1 venta cubierta');

    await act(async () => {
      screen.getByTestId('summary-screen').props.refreshControl.props.onRefresh();
    });

    expect(await screen.findByTestId('summary-attention')).toHaveTextContent('1 venta en revisión');
    expect(screen.getByTestId('summary-covered')).toHaveTextContent('0 ventas cubiertas');
  });

  it('distinguishes a failure from a day without income', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /merchants': singleMerchant,
      'GET /merchants/m-1/summary': [
        'offline',
        summary('day', '2026-12-07', '2026-12-07', { received: 0, transfers: 0, covered: 0 }),
      ],
    });
    await openSummary();

    expect(await screen.findByTestId('summary-error')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('summary-retry'));

    expect(await screen.findByTestId('summary-received')).toHaveTextContent('$0.00');
    expect(screen.getByTestId('summary-empty')).toHaveTextContent(/Tu día apenas empieza/);
  });

  it('greets an empty today like the Pen and offers to start a charge', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /merchants': singleMerchant,
      'GET /merchants/m-1/summary': summary('day', '2026-12-07', '2026-12-07', {
        received: 0,
        transfers: 0,
        covered: 0,
      }),
    });
    await renderApp(
      { index: () => null, summary: SummaryScreen, 'charge/new': ChargeStub },
      { initialUrl: '/summary', storage: signedInStorage() },
    );

    expect(await screen.findByTestId('summary-transfers')).toHaveTextContent('Sin pagos todavía');
    expect(screen.getByTestId('summary-empty')).toHaveTextContent(
      'Tu día apenas empiezaAún no hay cobros recibidos hoy. En cuanto el banco confirme el primero, aparecerá aquí.',
    );
    expect(screen.queryByTestId('summary-covered')).toBeNull();
    expect(screen.getByTestId('summary-empty-content')).toHaveStyle({
      paddingTop: 16,
      paddingHorizontal: 28,
      gap: 14,
    });
    expect(screen.getByTestId('summary-empty-block')).toHaveStyle({ gap: 34 });
    await fireEvent.press(screen.getByTestId('summary-start-charge'));

    expect(await screen.findByTestId('charge-stub')).toBeOnTheScreen();
  });

  it('says a past period had no payments without offering a charge', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /merchants': singleMerchant,
      'GET /merchants/m-1/summary': [
        summary('day', '2026-12-07', '2026-12-07', { received: 30000, transfers: 1, covered: 1 }),
        summary('day', '2026-12-06', '2026-12-06', { received: 0, transfers: 0, covered: 0 }),
      ],
    });
    await openSummary();
    await screen.findByTestId('summary-covered');

    await fireEvent.press(screen.getByTestId('summary-previous'));

    expect(await screen.findByTestId('summary-empty')).toHaveTextContent(
      'Sin pagos en este periodoNo hubo pagos recibidos en este periodo.',
    );
    expect(screen.getByTestId('summary-transfers')).toHaveTextContent('0 transferencias');
    expect(screen.getByTestId('summary-period')).toHaveTextContent('domingo 6 de diciembre');
    expect(screen.queryByTestId('summary-start-charge')).toBeNull();
  });

  it('keeps the Pen segment height and gives every period tab a 48 point touch target', async () => {
    routeFetch({
      'GET /auth/me': me,
      'GET /merchants': singleMerchant,
      'GET /merchants/m-1/summary': summary('day', '2026-12-07', '2026-12-07', {
        received: 0,
        transfers: 0,
        covered: 0,
      }),
    });
    await openSummary();

    await screen.findByTestId('summary-received');
    for (const tab of screen.getAllByTestId(/^summary-period-(day|week|month)$/)) {
      expect(tab).toHaveStyle({ minHeight: 34 });
      expect(tab).toHaveProp('hitSlop', { top: 7, bottom: 7 });
    }
  });
});
