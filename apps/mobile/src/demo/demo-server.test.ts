import { requestQrAttempt } from '@/api/attempts';
import { fetchIdentity, login } from '@/api/auth';
import { listSales } from '@/api/history';
import { listMerchants, readReceiver } from '@/api/merchants';
import { createSale, readSale } from '@/api/sales';
import { readPeriodSummary } from '@/api/summary';
import { DEMO_API_URL } from '@/config/environment';

import { createDemoServer, DEMO_EMAIL, DEMO_PASSWORD, demoServer } from './demo-server';

const signIn = async (): Promise<string> => {
  const result = await login(DEMO_API_URL, DEMO_EMAIL, DEMO_PASSWORD);
  if (!result.ok) {
    throw new Error(`demo sign in failed: ${result.kind}`);
  }
  return result.session.accessToken;
};

const merchantOf = async (token: string): Promise<string> => {
  const result = await listMerchants(DEMO_API_URL, token);
  if (!result.ok || result.merchants.length === 0) {
    throw new Error('demo merchant missing');
  }
  return result.merchants[0].id;
};

const newSale = async (token: string, merchantId: string, key = 'demo-key-0001') => {
  const result = await createSale(
    DEMO_API_URL,
    token,
    { merchant_id: merchantId, amount_cents: 12550, concept: 'Pedido de demostración' },
    key,
  );
  if (!result.ok) {
    throw new Error(`demo sale failed: ${result.kind}`);
  }
  return result;
};

const rawStatus = async (
  server: ReturnType<typeof createDemoServer>,
  path: string,
  init: RequestInit = {},
): Promise<number> => (await server.fetch(`${DEMO_API_URL}${path}`, init)).status;

const rawJson = async (
  server: ReturnType<typeof createDemoServer>,
  path: string,
  init: RequestInit = {},
): Promise<unknown> => (await server.fetch(`${DEMO_API_URL}${path}`, init)).json();

const rawToken = async (server: ReturnType<typeof createDemoServer>): Promise<string> => {
  const body = await rawJson(server, '/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: DEMO_EMAIL, password: DEMO_PASSWORD }),
  });
  const token =
    typeof body === 'object' && body !== null && 'access_token' in body ? body.access_token : null;
  if (typeof token !== 'string') {
    throw new Error('demo sign in failed');
  }
  return token;
};

const today = (): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(new Date());

describe('demo server', () => {
  let fetchSpy: jest.SpyInstance;

  beforeEach(() => {
    demoServer.reset();
    fetchSpy = jest.spyOn(global, 'fetch');
  });

  afterEach(() => {
    expect(fetchSpy).not.toHaveBeenCalled();
    jest.restoreAllMocks();
  });

  it('signs in only the published demo account and names it', async () => {
    const wrong = await login(DEMO_API_URL, 'operadora@banco.example', 'Contraseña-Real-1');
    const token = await signIn();
    const identity = await fetchIdentity(DEMO_API_URL, token);

    expect(wrong).toEqual({ ok: false, kind: 'unauthenticated', status: 401 });
    expect(identity).toEqual({
      ok: true,
      identity: {
        reference: 'demo-operator',
        email: DEMO_EMAIL,
        role: 'operator',
        status: 'active',
      },
    });
  });

  it('offers one synthetic merchant whose receiver can issue charges', async () => {
    const token = await signIn();
    const merchantId = await merchantOf(token);

    expect(await listMerchants(DEMO_API_URL, token)).toEqual({
      ok: true,
      merchants: [{ id: merchantId, name: 'Panadería Demostración' }],
    });
    expect(await readReceiver(DEMO_API_URL, merchantId, token)).toEqual({
      ok: true,
      lookup: {
        kind: 'configured',
        receiver: {
          beneficiaryName: 'Panadería Demostración SA de CV',
          maskedAccount: '**************0000',
          enabled: true,
          canIssue: true,
          blockedReason: null,
        },
      },
    });
  });

  it('creates a sale once per idempotency key', async () => {
    const token = await signIn();
    const merchantId = await merchantOf(token);

    const first = await newSale(token, merchantId);
    const again = await newSale(token, merchantId);

    expect(first.replayed).toBe(false);
    expect(again.replayed).toBe(true);
    expect(again.sale.id).toBe(first.sale.id);
    expect(first.sale.status).toBe('open');
    expect(first.sale.amountCents).toBe(12550);
  });

  it('shows a simulated QR and turns it into a simulated received payment on demand', async () => {
    const token = await signIn();
    const merchantId = await merchantOf(token);
    const { sale } = await newSale(token, merchantId);

    const attempt = await requestQrAttempt(DEMO_API_URL, token, sale.id, 'demo-attempt-0001');
    const paid = demoServer.simulatePayment(sale.id);
    const read = await readSale(DEMO_API_URL, token, sale.id);

    expect(attempt.ok && attempt.attempt.status).toBe('pending');
    expect(attempt.ok && attempt.attempt.simulated).toBe(true);
    expect(attempt.ok && attempt.attempt.qrPayload).toMatch(/^TAPPY-DEMO\|/);
    expect(paid).toBe(true);
    expect(read.ok && read.sale.status).toBe('paid');
    expect(read.ok && read.sale.covered).toBe(true);
    expect(read.ok && read.sale.latestAttempt?.simulated).toBe(true);
    expect(read.ok && read.sale.latestAttempt?.nextAction).toBe('none');
    expect(read.ok && read.sale.transfers).toHaveLength(1);
  });

  it('pays only the latest QR and retires the earlier one', async () => {
    const token = await signIn();
    const merchantId = await merchantOf(token);
    const { sale } = await newSale(token, merchantId);
    const first = await requestQrAttempt(DEMO_API_URL, token, sale.id, 'demo-attempt-0001');
    await requestQrAttempt(DEMO_API_URL, token, sale.id, 'demo-attempt-0002');

    demoServer.simulatePayment(sale.id);
    const read = await readSale(DEMO_API_URL, token, sale.id);

    expect(read.ok && read.sale.status).toBe('paid');
    expect(read.ok && read.sale.latestAttempt?.status).toBe('paid');
    expect(read.ok && read.sale.latestAttempt?.id).not.toBe(first.ok && first.attempt.id);
    expect(read.ok && read.sale.attemptCount).toBe(2);
    expect(read.ok && read.sale.transfers).toHaveLength(1);
  });

  it('never reuses a sale id from an earlier launch of the app', async () => {
    const earlier = createDemoServer(() => new Date('2026-12-09T10:00:00Z'));
    const later = createDemoServer(() => new Date('2026-12-09T10:05:00Z'));

    const earlierSales = await rawJson(earlier, '/sales', {
      headers: { Authorization: `Bearer ${await rawToken(earlier)}` },
    });
    const laterSales = await rawJson(later, '/sales', {
      headers: { Authorization: `Bearer ${await rawToken(later)}` },
    });

    expect(JSON.stringify(earlierSales)).not.toBe(JSON.stringify(laterSales));
    expect(JSON.stringify(laterSales)).not.toMatch(/"id":"demo-sale-000001"/);
  });

  it('answers malformed requests as invalid instead of failing', async () => {
    const server = createDemoServer(() => new Date('2026-12-09T18:00:00Z'));
    const authorization = { Authorization: `Bearer ${await rawToken(server)}` };

    expect(
      await rawStatus(server, '/merchants/demo-merchant/summary?period=day&date=nope', {
        headers: authorization,
      }),
    ).toBe(422);
    expect(
      await rawStatus(server, '/merchants/demo-merchant/summary?period=day&date=2026-02-31', {
        headers: authorization,
      }),
    ).toBe(422);
    expect(await rawStatus(server, '/sales?limit=muchos', { headers: authorization })).toBe(422);
    expect(await rawStatus(server, '/auth/login', { method: 'POST', body: '{' })).toBe(422);
  });

  it('refuses to simulate a payment without a QR waiting for it', async () => {
    const token = await signIn();
    const merchantId = await merchantOf(token);
    const { sale } = await newSale(token, merchantId);

    expect(demoServer.simulatePayment(sale.id)).toBe(false);
    expect(demoServer.simulatePayment('missing-sale')).toBe(false);
  });

  it('lists and summarizes the demo sales of today', async () => {
    const token = await signIn();
    const merchantId = await merchantOf(token);
    const { sale } = await newSale(token, merchantId);
    await requestQrAttempt(DEMO_API_URL, token, sale.id, 'demo-attempt-0001');
    demoServer.simulatePayment(sale.id);

    const history = await listSales(DEMO_API_URL, token, {
      merchantId,
      status: 'paid',
      cursor: null,
    });
    const summary = await readPeriodSummary(DEMO_API_URL, token, {
      merchantId,
      period: 'day',
      date: null,
    });

    expect(history.ok && history.page.items[0]?.id).toBe(sale.id);
    expect(history.ok && history.page.items.every((item) => item.status === 'paid')).toBe(true);
    expect(summary.ok && summary.summary.start).toBe(today());
    expect(summary.ok && summary.summary.counts.received_amount_cents).toBeGreaterThanOrEqual(
      12550,
    );
    expect(summary.ok && summary.summary.days).toHaveLength(1);
  });

  it('summarizes a whole week day by day', async () => {
    const token = await signIn();
    const merchantId = await merchantOf(token);

    const summary = await readPeriodSummary(DEMO_API_URL, token, {
      merchantId,
      period: 'week',
      date: null,
    });

    expect(summary.ok && summary.summary.days).toHaveLength(7);
    expect(summary.ok && summary.summary.counts.covered_sale_count).toBeGreaterThan(0);
  });

  it('goes back to the known synthetic data and forgets sessions on reset', async () => {
    const token = await signIn();
    const merchantId = await merchantOf(token);
    const { sale } = await newSale(token, merchantId);
    const before = await listSales(DEMO_API_URL, token, { merchantId, status: null, cursor: null });

    demoServer.reset();
    const fresh = await signIn();

    expect(await readSale(DEMO_API_URL, token, sale.id)).toEqual({
      ok: false,
      kind: 'unauthenticated',
      status: 401,
    });
    expect(await readSale(DEMO_API_URL, fresh, sale.id)).toEqual({
      ok: false,
      kind: 'not_found',
      status: 404,
    });
    const after = await listSales(DEMO_API_URL, fresh, { merchantId, status: null, cursor: null });
    expect(before.ok && before.page.items).toHaveLength(4);
    expect(after.ok && after.page.items).toHaveLength(3);
  });

  it('answers an unknown route as not found', async () => {
    const token = await signIn();

    expect(await readSale(DEMO_API_URL, token, '../operators')).toEqual({
      ok: false,
      kind: 'not_found',
      status: 404,
    });
  });
});
