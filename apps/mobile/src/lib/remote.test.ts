import { failed, remoteOf } from './remote';

describe('remoteOf', () => {
  it('keeps the data and flags a refresh that failed', () => {
    const state = remoteOf({ data: 3, isError: true });

    expect(state).toEqual({ kind: 'ready', data: 3, refreshFailed: true });
    expect(failed(state)).toBe(true);
  });

  it('reports a failure without data', () => {
    expect(failed(remoteOf({ data: undefined, isError: true }))).toBe(true);
  });

  it('waits while there is neither data nor failure', () => {
    const state = remoteOf({ data: undefined, isError: false });

    expect(state).toEqual({ kind: 'loading' });
    expect(failed(state)).toBe(false);
  });

  it('shows fresh data as ready without a failure', () => {
    expect(failed(remoteOf({ data: [], isError: false }))).toBe(false);
  });
});
