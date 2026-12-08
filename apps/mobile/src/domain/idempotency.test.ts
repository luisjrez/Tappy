import { createIdempotencyKey } from './idempotency';

describe('createIdempotencyKey', () => {
  it('produces keys accepted by the API and distinct per confirmation', () => {
    const first = createIdempotencyKey();
    const second = createIdempotencyKey();

    expect(first).toMatch(/^[A-Za-z0-9_-]{8,128}$/);
    expect(second).toMatch(/^[A-Za-z0-9_-]{8,128}$/);
    expect(first).not.toBe(second);
  });
});
