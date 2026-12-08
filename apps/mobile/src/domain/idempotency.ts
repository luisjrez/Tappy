import { randomUUID } from 'expo-crypto';

export const createIdempotencyKey = (): string => randomUUID();
