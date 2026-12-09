import { listMerchants, readReceiver } from './merchants';

const apiUrl = 'https://api.example.test';

const answer = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });

const merchant = {
  id: 'm-1',
  name: 'Panadería Aurora',
  members: [{ reference: 'ref-a', email: 'operadora.a@tappy.example' }],
};

describe('merchants api', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('lists only the id and name of authorized merchants', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValueOnce(answer(200, [merchant]));

    expect(await listMerchants(apiUrl, 'token')).toEqual({
      ok: true,
      merchants: [{ id: 'm-1', name: 'Panadería Aurora' }],
    });
  });

  it('reads the receiver of a merchant', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValueOnce(
      answer(200, {
        beneficiary_name: 'Panadería Aurora SA de CV',
        masked_account: '**************4821',
        enabled: true,
        can_issue: true,
        blocked_reason: null,
      }),
    );

    expect(await readReceiver(apiUrl, 'm-1', 'token')).toEqual({
      ok: true,
      lookup: {
        kind: 'configured',
        receiver: {
          beneficiaryName: 'Panadería Aurora SA de CV',
          maskedAccount: '**************4821',
          enabled: true,
          canIssue: true,
          blockedReason: null,
        },
      },
    });
  });

  it('tells a missing receiver apart from a merchant that is no longer accessible', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(answer(404, { detail: 'Not found' }))
      .mockResolvedValueOnce(answer(200, merchant));
    expect(await readReceiver(apiUrl, 'm-1', 'token')).toEqual({
      ok: true,
      lookup: { kind: 'missing' },
    });

    jest.restoreAllMocks();
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(answer(404, { detail: 'Not found' }))
      .mockResolvedValueOnce(answer(404, { detail: 'Not found' }));
    expect(await readReceiver(apiUrl, 'm-1', 'token')).toEqual({
      ok: false,
      kind: 'not_found',
      status: 404,
    });
  });

  it('encodes the merchant id in the path', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValueOnce(answer(500, {}));

    await readReceiver(apiUrl, '../operators', 'token');

    expect(fetchSpy.mock.calls[0][0]).toBe(`${apiUrl}/merchants/..%2Foperators/receiver`);
  });
});
