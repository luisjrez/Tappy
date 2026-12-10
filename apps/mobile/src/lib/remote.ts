export type Remote<T> =
  { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; data: T; refreshFailed: boolean };

type QueryView<T> = { data: T | undefined; isError: boolean };

export const remoteOf = <T>({ data, isError }: QueryView<T>): Remote<T> => {
  if (data !== undefined) {
    return { kind: 'ready', data, refreshFailed: isError };
  }
  return isError ? { kind: 'error' } : { kind: 'loading' };
};

export const failed = (state: Remote<unknown>): boolean =>
  state.kind === 'error' || (state.kind === 'ready' && state.refreshFailed);
