export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const stringField = (source: unknown, key: string): string | undefined => {
  const value = isRecord(source) ? source[key] : undefined;
  return typeof value === 'string' ? value : undefined;
};

export const numberField = (source: unknown, key: string): number | undefined => {
  const value = isRecord(source) ? source[key] : undefined;
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
};

export const booleanField = (source: unknown, key: string): boolean | undefined => {
  const value = isRecord(source) ? source[key] : undefined;
  return typeof value === 'boolean' ? value : undefined;
};

export const nullableStringField = (source: unknown, key: string): string | null | undefined => {
  const value = isRecord(source) ? source[key] : undefined;
  if (value === null) {
    return null;
  }
  return typeof value === 'string' ? value : undefined;
};
