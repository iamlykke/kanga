import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ZodType } from 'zod';
import { createJSONStorage, type PersistOptions } from 'zustand/middleware';

/**
 * Options for Zustand's `persist` over AsyncStorage (contracts/storage.md). Only the fields in
 * `schema` are saved, and what's loaded back is validated: if the stored value is damaged or
 * from an unknown shape, the store keeps its defaults instead of crashing the app.
 */
export function persistOptions<State, Persisted>(
  name: string,
  schema: ZodType<Persisted>,
  pick: (state: State) => Persisted,
): PersistOptions<State, Persisted> {
  return {
    name,
    version: 1,
    storage: createJSONStorage(() => AsyncStorage),
    partialize: pick,
    merge: (persisted, current) => {
      if (persisted === undefined) return current;
      const parsed = schema.safeParse(persisted);
      if (!parsed.success) {
        console.warn(`[persist] ignoring invalid "${name}"`, parsed.error.issues);
        return current;
      }
      return { ...current, ...parsed.data };
    },
  };
}
