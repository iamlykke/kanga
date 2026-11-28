import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { z } from 'zod';

import { persistOptions } from '@/shared/lib/persist';

import { ratesCacheSchema, type RatesCache } from './model';

interface RatesState {
  /** Last good rates; kept forever so totals work offline. */
  cache: RatesCache | null;
  setCache: (cache: RatesCache) => void;
}

export const useRates = create<RatesState>()(
  persist(
    (set) => ({
      cache: null,
      setCache: (cache) => set({ cache }),
    }),
    persistOptions(
      'et.rates.v1',
      z.object({ cache: ratesCacheSchema.nullable() }),
      (s: RatesState) => ({
        cache: s.cache,
      }),
    ),
  ),
);
