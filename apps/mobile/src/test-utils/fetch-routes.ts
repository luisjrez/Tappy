type RouteAnswer = { status: number; body?: unknown } | 'offline';

export type FetchRoutes = Record<string, RouteAnswer | RouteAnswer[]>;

const pathOf = (input: RequestInfo | URL): string => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  return new URL(url).pathname;
};

export const routeFetch = (routes: FetchRoutes) => {
  const queues = new Map(
    Object.entries(routes).map(([route, answers]) => [
      route,
      Array.isArray(answers) ? [...answers] : [answers],
    ]),
  );
  return jest.spyOn(global, 'fetch').mockImplementation(async (input, init) => {
    const key = `${init?.method ?? 'GET'} ${pathOf(input)}`;
    const queue = queues.get(key);
    if (queue === undefined || queue.length === 0) {
      throw new Error(`Unexpected request ${key}`);
    }
    const next = queue.length > 1 ? queue.shift() : queue[0];
    if (next === undefined || next === 'offline') {
      throw new TypeError('Network request failed');
    }
    return new Response(next.body === undefined ? null : JSON.stringify(next.body), {
      status: next.status,
      headers: { 'Content-Type': 'application/json' },
    });
  });
};
