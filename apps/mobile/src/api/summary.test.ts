import { readPeriodSummary, type SummaryQuery } from './summary';

const apiUrl = 'https://api.example.test';

const answer = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });

const weekly = {
  merchant_id: 'm-1',
  period: 'week',
  start: '2026-12-07',
  end: '2026-12-13',
  timezone: 'America/Mexico_City',
  received_amount_cents: 75000,
  currency: 'MXN',
  transfer_count: 4,
  covered_sale_count: 4,
  review_sale_count: 1,
  open_exception_count: 0,
  reception_dated_transfer_count: 1,
  days: [
    { date: '2026-12-07', received_amount_cents: 45000, transfer_count: 2, covered_sale_count: 2 },
  ],
};

describe('summary api', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('reads a period summary for a given date', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValueOnce(answer(200, weekly));

    expect(
      await readPeriodSummary(apiUrl, 'token', {
        merchantId: 'm-1',
        period: 'week',
        date: '2026-12-08',
      }),
    ).toEqual({
      ok: true,
      summary: {
        period: 'week',
        start: '2026-12-07',
        end: '2026-12-13',
        timezone: 'America/Mexico_City',
        counts: {
          received_amount_cents: 75000,
          currency: 'MXN',
          transfer_count: 4,
          covered_sale_count: 4,
          review_sale_count: 1,
          open_exception_count: 0,
        },
        receptionDatedTransfers: 1,
        days: [{ date: '2026-12-07', receivedCents: 45000, transferCount: 2 }],
      },
    });
    const [url] = fetchSpy.mock.calls[0];
    expect(String(url)).toBe(`${apiUrl}/merchants/m-1/summary?period=week&date=2026-12-08`);
  });

  it('lets the server decide today when no date is given', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValueOnce(answer(200, weekly));

    await readPeriodSummary(apiUrl, 'token', { merchantId: 'm-1', period: 'day', date: null });

    expect(String(fetchSpy.mock.calls[0][0])).toBe(`${apiUrl}/merchants/m-1/summary?period=day`);
  });

  it('rejects a summary in another currency or without days', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(answer(200, { ...weekly, currency: 'USD' }))
      .mockResolvedValueOnce(answer(200, { ...weekly, days: null }));

    const query: SummaryQuery = { merchantId: 'm-1', period: 'week', date: null };
    expect(await readPeriodSummary(apiUrl, 'token', query)).toEqual({
      ok: false,
      kind: 'malformed',
    });
    expect(await readPeriodSummary(apiUrl, 'token', query)).toEqual({
      ok: false,
      kind: 'malformed',
    });
  });

  it('reports a merchant that is no longer accessible', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(answer(404, { detail: 'Merchant not found' }));

    const result = await readPeriodSummary(apiUrl, 'token', {
      merchantId: 'm-1',
      period: 'month',
      date: null,
    });
    expect(result).toMatchObject({ ok: false, kind: 'not_found' });
  });
});
