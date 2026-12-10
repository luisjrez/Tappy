import { randomUUID } from 'expo-crypto';

import { DEMO_API_URL } from '@/config/environment';
import { demoServer } from '@/demo/demo-server';
import { isRecord, numberField, stringField } from '@/lib/guards';

export type HttpMethod = 'GET' | 'POST' | 'PUT';

export type ApiRequest = {
  method: HttpMethod;
  path: string;
  body?: unknown;
  accessToken?: string;
  idempotencyKey?: string;
};

export type ApiFailure =
  | { ok: false; kind: 'network' }
  | { ok: false; kind: 'unauthenticated'; status: 401 }
  | { ok: false; kind: 'forbidden'; status: 403 }
  | { ok: false; kind: 'not_found'; status: 404 }
  | { ok: false; kind: 'conflict'; status: 409 }
  | { ok: false; kind: 'invalid'; status: 422; fields: string[] }
  | { ok: false; kind: 'quota'; status: 429; retryAfterSeconds: number | null }
  | { ok: false; kind: 'provider'; status: 502 }
  | { ok: false; kind: 'server'; status: number; reference: string | null };

export type ApiResult = { ok: true; status: number; data: unknown } | ApiFailure;

const REQUEST_TIMEOUT_MS = 15_000;

type RequestOptions = { timeoutMs?: number };

const requestId = (): string => randomUUID().replaceAll('-', '');

const readBody = async (response: Response): Promise<unknown> => {
  try {
    return await response.json();
  } catch {
    return null;
  }
};

const fieldNames = (body: unknown): string[] => {
  const detail = isRecord(body) ? body.detail : undefined;
  if (!Array.isArray(detail)) {
    return [];
  }
  return detail.flatMap((issue) => {
    const location = isRecord(issue) ? issue.loc : undefined;
    const last = Array.isArray(location) ? location[location.length - 1] : undefined;
    return typeof last === 'string' ? [last] : [];
  });
};

const toFailure = (status: number, body: unknown): ApiFailure => {
  switch (status) {
    case 401:
      return { ok: false, kind: 'unauthenticated', status };
    case 403:
      return { ok: false, kind: 'forbidden', status };
    case 404:
      return { ok: false, kind: 'not_found', status };
    case 409:
      return { ok: false, kind: 'conflict', status };
    case 422:
      return { ok: false, kind: 'invalid', status, fields: fieldNames(body) };
    case 429:
      return {
        ok: false,
        kind: 'quota',
        status,
        retryAfterSeconds: numberField(body, 'retry_after_seconds') ?? null,
      };
    case 502:
      return { ok: false, kind: 'provider', status };
    default:
      return {
        ok: false,
        kind: 'server',
        status,
        reference: stringField(body, 'reference') ?? null,
      };
  }
};

export const requestJson = async (
  baseUrl: string,
  request: ApiRequest,
  options: RequestOptions = {},
): Promise<ApiResult> => {
  const headers = new Headers({ Accept: 'application/json', 'X-Request-ID': requestId() });
  if (request.body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }
  if (request.accessToken !== undefined) {
    headers.set('Authorization', `Bearer ${request.accessToken}`);
  }
  if (request.idempotencyKey !== undefined) {
    headers.set('Idempotency-Key', request.idempotencyKey);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? REQUEST_TIMEOUT_MS);
  let response: Response;
  try {
    const send = baseUrl === DEMO_API_URL ? demoServer.fetch : fetch;
    response = await send(`${baseUrl}${request.path}`, {
      method: request.method,
      headers,
      body: request.body === undefined ? undefined : JSON.stringify(request.body),
      signal: controller.signal,
    });
  } catch {
    return { ok: false, kind: 'network' };
  } finally {
    clearTimeout(timer);
  }
  const body = await readBody(response);
  return response.ok
    ? { ok: true, status: response.status, data: body }
    : toFailure(response.status, body);
};
