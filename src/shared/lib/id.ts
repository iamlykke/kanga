import { randomUUID } from 'expo-crypto';

/** UUID v4 for every stored record. */
export function newId(): string {
  return randomUUID();
}
