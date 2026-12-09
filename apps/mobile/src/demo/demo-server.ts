import { DEMO_API_URL } from '@/config/environment';
import { isRecord, numberField, stringField } from '@/lib/guards';

import { calendarDay, periodDays } from './demo-calendar';

export const DEMO_EMAIL = 'demo@tappy.demo';
export const DEMO_PASSWORD = 'demostracion';

const MERCHANT_ID = 'demo-merchant';
const MERCHANT_NAME = 'Panadería Demostración';
const BENEFICIARY = 'Panadería Demostración SA de CV';
const MASKED_ACCOUNT = '**************0000';
const QR_LIFETIME_MS = 6 * 60 * 1000;
const SESSION_LIFETIME_MS = 60 * 60 * 1000;
const REFRESH_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

type DemoAttempt = {
  id: string;
  key: string;
  status: 'pending' | 'paid' | 'expired';
  createdAt: Date;
};
type DemoTransfer = { id: string; amountCents: number; occurredAt: Date };
type DemoSale = {
  id: string;
  key: string | null;
  reference: string;
  amountCents: number;
  concept: string | null;
  createdAt: Date;
  attempts: DemoAttempt[];
  transfers: DemoTransfer[];
};

type DemoRequest = {
  method: string;
  path: string;
  query: Map<string, string>;
  body: unknown;
  malformed: boolean;
  token: string | null;
  idempotencyKey: string | null;
};

type DemoResponse = { status: number; body?: unknown };

const invalid: DemoResponse = { status: 422, body: { detail: [] } };
const notFound: DemoResponse = { status: 404, body: { detail: 'Not found' } };
const unauthenticated: DemoResponse = { status: 401, body: { detail: 'Not authenticated' } };

const iso = (moment: Date): string => moment.toISOString().replace(/\.\d{3}Z$/, 'Z');

const confirmedCents = (sale: DemoSale): number =>
  sale.transfers.reduce((total, transfer) => total + transfer.amountCents, 0);

const isPaid = (sale: DemoSale): boolean => confirmedCents(sale) >= sale.amountCents;

const referenceOf = (saleId: string): string => `DEMO${saleId.slice(-6)}`;

const isCalendarDate = (value: string): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) &&
  new Date(`${value}T00:00:00Z`).toISOString().startsWith(value);

const parseBody = (raw: BodyInit | null | undefined): { body: unknown; malformed: boolean } => {
  if (typeof raw !== 'string') {
    return { body: null, malformed: false };
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return { body: isRecord(parsed) ? parsed : null, malformed: false };
  } catch {
    return { body: null, malformed: true };
  }
};

const attemptBody = (sale: DemoSale, attempt: DemoAttempt) => ({
  id: attempt.id,
  sale_id: sale.id,
  sale_reference: sale.reference,
  method: 'qr',
  status: attempt.status,
  simulated: true,
  provider_request_id: `DEMO${attempt.id.slice(-6)}`,
  qr_payload: attempt.status === 'pending' ? `TAPPY-DEMO|${sale.reference}|${attempt.id}` : null,
  provider_folio: null,
  payer_phone: null,
  payment_url: null,
  failure_code: null,
  created_at: iso(attempt.createdAt),
  expires_at: iso(new Date(attempt.createdAt.getTime() + QR_LIFETIME_MS)),
  next_action: attempt.status === 'pending' ? 'show_qr' : 'none',
  verified_at: attempt.status === 'paid' ? iso(attempt.createdAt) : null,
  withdrawn_at: null,
  previous_attempt_id: null,
  late_payment_possible: false,
});

const transferBody = (transfer: DemoTransfer) => ({
  provider_transaction_id: transfer.id,
  amount_cents: transfer.amountCents,
  occurred_at: iso(transfer.occurredAt),
  dated_by: 'bank',
  received_at: iso(transfer.occurredAt),
  beneficiary_name: BENEFICIARY,
  masked_account: MASKED_ACCOUNT,
});

const saleHeader = (sale: DemoSale) => ({
  id: sale.id,
  merchant_id: MERCHANT_ID,
  reference: sale.reference,
  amount_cents: sale.amountCents,
  currency: 'MXN',
  concept: sale.concept,
  status: isPaid(sale) ? 'paid' : 'open',
  beneficiary_name: BENEFICIARY,
  masked_account: MASKED_ACCOUNT,
  created_at: iso(sale.createdAt),
  confirmed_amount_cents: confirmedCents(sale),
  covered: isPaid(sale),
});

const saleBody = (sale: DemoSale) => ({
  ...saleHeader(sale),
  attempts: sale.attempts.map((attempt) => attemptBody(sale, attempt)),
  transfers: sale.transfers.map(transferBody),
  exceptions: [],
});

const historyItem = (sale: DemoSale) => ({
  ...saleHeader(sale),
  attempt_count: sale.attempts.length,
});

const readRequest = (input: string, init: RequestInit | undefined): DemoRequest => {
  const [path, search = ''] = input.slice(DEMO_API_URL.length).split('?');
  const query = new Map(
    search
      .split('&')
      .filter((pair) => pair !== '')
      .map((pair): [string, string] => {
        const [key, value = ''] = pair.split('=');
        return [decodeURIComponent(key), decodeURIComponent(value.replaceAll('+', ' '))];
      }),
  );
  const headers = new Headers(init?.headers);
  const authorization = headers.get('Authorization');
  const { body, malformed } = parseBody(init?.body);
  return {
    method: init?.method ?? 'GET',
    path,
    query,
    body,
    malformed,
    token: authorization?.startsWith('Bearer ') ? authorization.slice('Bearer '.length) : null,
    idempotencyKey: headers.get('Idempotency-Key'),
  };
};

export const createDemoServer = (now: () => Date) => {
  const launch = now().getTime().toString(36);
  let counter = 0;
  let sales: DemoSale[] = [];
  const accessTokens = new Set<string>();
  const refreshTokens = new Set<string>();

  const nextId = (prefix: string): string => {
    counter += 1;
    return `${prefix}-${launch}-${String(counter).padStart(6, '0')}`;
  };

  const seedSale = (amountCents: number, concept: string, ageMs: number): DemoSale => {
    const createdAt = new Date(now().getTime() - ageMs);
    const id = nextId('demo-sale');
    return {
      id,
      key: null,
      reference: referenceOf(id),
      amountCents,
      concept,
      createdAt,
      attempts: [{ id: nextId('demo-attempt'), key: id, status: 'paid', createdAt }],
      transfers: [{ id: nextId('DEMO-TX'), amountCents, occurredAt: createdAt }],
    };
  };

  const reset = () => {
    accessTokens.clear();
    refreshTokens.clear();
    sales = [
      seedSale(24000, 'Pastel de cumpleaños', 3 * DAY_MS),
      seedSale(8950, 'Bolillos y conchas', DAY_MS),
      seedSale(15000, 'Pan dulce para oficina', 60 * 1000),
    ];
  };

  const issueSession = (): DemoResponse => {
    const access = nextId('demo-access');
    const refresh = nextId('demo-refresh');
    accessTokens.add(access);
    refreshTokens.add(refresh);
    return {
      status: 200,
      body: {
        access_token: access,
        token_type: 'bearer',
        expires_at: iso(new Date(now().getTime() + SESSION_LIFETIME_MS)),
        refresh_token: refresh,
        refresh_expires_at: iso(new Date(now().getTime() + REFRESH_LIFETIME_MS)),
      },
    };
  };

  const signIn = (request: DemoRequest): DemoResponse =>
    stringField(request.body, 'email') === DEMO_EMAIL &&
    stringField(request.body, 'password') === DEMO_PASSWORD
      ? issueSession()
      : unauthenticated;

  const refresh = (request: DemoRequest): DemoResponse => {
    const token = stringField(request.body, 'refresh_token');
    if (token === undefined || !refreshTokens.delete(token)) {
      return unauthenticated;
    }
    return issueSession();
  };

  const createSale = (request: DemoRequest): DemoResponse => {
    const replay = sales.find((sale) => sale.key !== null && sale.key === request.idempotencyKey);
    if (replay) {
      return { status: 200, body: saleBody(replay) };
    }
    const amountCents = numberField(request.body, 'amount_cents');
    const concept = isRecord(request.body) ? request.body.concept : null;
    if (
      stringField(request.body, 'merchant_id') !== MERCHANT_ID ||
      amountCents === undefined ||
      amountCents < 1 ||
      (concept !== null && typeof concept !== 'string')
    ) {
      return invalid;
    }
    const id = nextId('demo-sale');
    const sale: DemoSale = {
      id,
      key: request.idempotencyKey,
      reference: referenceOf(id),
      amountCents,
      concept,
      createdAt: now(),
      attempts: [],
      transfers: [],
    };
    sales = [...sales, sale];
    return { status: 201, body: saleBody(sale) };
  };

  const requestAttempt = (sale: DemoSale, request: DemoRequest): DemoResponse => {
    const replay = sale.attempts.find((attempt) => attempt.key === request.idempotencyKey);
    if (replay) {
      return { status: 200, body: attemptBody(sale, replay) };
    }
    if (isPaid(sale)) {
      return { status: 409, body: { detail: 'Sale is not open' } };
    }
    const attempt: DemoAttempt = {
      id: nextId('demo-attempt'),
      key: request.idempotencyKey ?? nextId('demo-key'),
      status: 'pending',
      createdAt: now(),
    };
    sale.attempts = [
      ...sale.attempts.map((previous): DemoAttempt =>
        previous.status === 'pending' ? { ...previous, status: 'expired' } : previous,
      ),
      attempt,
    ];
    return { status: 201, body: attemptBody(sale, attempt) };
  };

  const history = (request: DemoRequest): DemoResponse => {
    const status = request.query.get('status');
    const limitText = request.query.get('limit') ?? '20';
    if (!/^[1-9]\d*$/.test(limitText)) {
      return invalid;
    }
    const limit = Number(limitText);
    const items = [...sales]
      .reverse()
      .filter((sale) => status === undefined || saleHeader(sale).status === status)
      .slice(0, limit)
      .map(historyItem);
    return { status: 200, body: { items, next_cursor: null } };
  };

  const receipt = (sale: DemoSale): DemoResponse => {
    const transfer = sale.transfers[0];
    if (!isPaid(sale) || transfer === undefined) {
      return notFound;
    }
    return {
      status: 200,
      body: {
        sale_id: sale.id,
        sale_reference: sale.reference,
        merchant_name: MERCHANT_NAME,
        beneficiary_name: BENEFICIARY,
        masked_account: MASKED_ACCOUNT,
        amount_cents: transfer.amountCents,
        currency: 'MXN',
        concept: sale.concept,
        provider_transaction_id: transfer.id,
        paid_at: iso(transfer.occurredAt),
        dated_by: 'bank',
        received_at: iso(transfer.occurredAt),
        simulated: true,
        under_review: false,
      },
    };
  };

  const summary = (request: DemoRequest): DemoResponse => {
    const period = request.query.get('period');
    const anchor = request.query.get('date') ?? calendarDay(now());
    if ((period !== 'day' && period !== 'week' && period !== 'month') || !isCalendarDate(anchor)) {
      return invalid;
    }
    const days = periodDays(period, anchor);
    const transfers = sales.flatMap((sale) =>
      sale.transfers.map((transfer) => ({ sale, transfer, day: calendarDay(transfer.occurredAt) })),
    );
    const inPeriod = transfers.filter((item) => days.includes(item.day));
    const received = inPeriod.reduce((total, item) => total + item.transfer.amountCents, 0);
    return {
      status: 200,
      body: {
        merchant_id: MERCHANT_ID,
        period,
        start: days[0],
        end: days[days.length - 1],
        timezone: 'America/Mexico_City',
        received_amount_cents: received,
        currency: 'MXN',
        transfer_count: inPeriod.length,
        covered_sale_count: new Set(inPeriod.map((item) => item.sale.id)).size,
        review_sale_count: 0,
        open_exception_count: 0,
        reception_dated_transfer_count: 0,
        days: days.map((day) => {
          const ofDay = inPeriod.filter((item) => item.day === day);
          return {
            date: day,
            received_amount_cents: ofDay.reduce(
              (total, item) => total + item.transfer.amountCents,
              0,
            ),
            transfer_count: ofDay.length,
          };
        }),
      },
    };
  };

  const saleRoute = (request: DemoRequest): DemoResponse => {
    const match = /^\/sales\/([^/]+)(\/attempts|\/receipt)?$/.exec(request.path);
    const sale = match ? sales.find((item) => item.id === decodeURIComponent(match[1])) : undefined;
    if (match === null || sale === undefined) {
      return notFound;
    }
    if (match[2] === '/attempts' && request.method === 'POST') {
      return requestAttempt(sale, request);
    }
    if (match[2] === '/receipt' && request.method === 'GET') {
      return receipt(sale);
    }
    return match[2] === undefined && request.method === 'GET'
      ? { status: 200, body: saleBody(sale) }
      : notFound;
  };

  const authorizedRoute = (request: DemoRequest): DemoResponse => {
    const route = `${request.method} ${request.path}`;
    switch (route) {
      case 'GET /auth/me':
        return {
          status: 200,
          body: {
            reference: 'demo-operator',
            email: DEMO_EMAIL,
            role: 'operator',
            status: 'active',
          },
        };
      case 'POST /auth/logout':
        accessTokens.delete(request.token ?? '');
        return { status: 204 };
      case 'GET /merchants':
        return { status: 200, body: [{ id: MERCHANT_ID, name: MERCHANT_NAME }] };
      case `GET /merchants/${MERCHANT_ID}`:
        return { status: 200, body: { id: MERCHANT_ID, name: MERCHANT_NAME } };
      case `GET /merchants/${MERCHANT_ID}/receiver`:
        return {
          status: 200,
          body: {
            beneficiary_name: BENEFICIARY,
            masked_account: MASKED_ACCOUNT,
            enabled: true,
            can_issue: true,
            blocked_reason: null,
          },
        };
      case `GET /merchants/${MERCHANT_ID}/summary`:
        return summary(request);
      case 'POST /sales':
        return createSale(request);
      case 'GET /sales':
        return history(request);
      default:
        return saleRoute(request);
    }
  };

  const handle = (request: DemoRequest): DemoResponse => {
    if (request.malformed) {
      return invalid;
    }
    if (request.method === 'POST' && request.path === '/auth/login') {
      return signIn(request);
    }
    if (request.method === 'POST' && request.path === '/auth/refresh') {
      return refresh(request);
    }
    if (request.token === null || !accessTokens.has(request.token)) {
      return unauthenticated;
    }
    return authorizedRoute(request);
  };

  const simulatePayment = (saleId: string): boolean => {
    const sale = sales.find((item) => item.id === saleId);
    const attempt = sale?.attempts.at(-1);
    if (sale === undefined || attempt === undefined || attempt.status !== 'pending') {
      return false;
    }
    attempt.status = 'paid';
    sale.transfers = [
      ...sale.transfers,
      { id: nextId('DEMO-TX'), amountCents: sale.amountCents, occurredAt: now() },
    ];
    return true;
  };

  const fetch = async (input: string, init?: RequestInit): Promise<Response> => {
    const response = handle(readRequest(input, init));
    return new Response(response.body === undefined ? null : JSON.stringify(response.body), {
      status: response.status,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  reset();
  return { fetch, reset, simulatePayment };
};

type DemoServer = ReturnType<typeof createDemoServer>;

let running: DemoServer | null = null;

const current = (): DemoServer => {
  running ??= createDemoServer(() => new Date());
  return running;
};

export const demoServer: DemoServer = {
  fetch: (input, init) => current().fetch(input, init),
  reset: () => current().reset(),
  simulatePayment: (saleId) => current().simulatePayment(saleId),
};
