import { z } from 'zod';

import { isCurrencyCode, type CurrencyCode } from './currency';
import { isIsoDate, type IsoDate } from './dates';

/** zod schemas for the app's branded types, reused by forms and persisted state. */
export const currencyCodeSchema = z.custom<CurrencyCode>(
  (value) => typeof value === 'string' && isCurrencyCode(value),
  { message: 'Unsupported currency' },
);

export const isoDateSchema = z.custom<IsoDate>(
  (value) => typeof value === 'string' && isIsoDate(value),
  { message: 'Invalid date' },
);
