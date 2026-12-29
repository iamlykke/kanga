import { DrizzleQueryError } from 'drizzle-orm/errors';

/**
 * Drizzle puts the query's values into the error message: amounts, wallet names, notes. Crash
 * reports (entities/analytics) carry that message, so the values are taken out as the error is
 * built. They stay on `params` for debugging.
 */
Object.defineProperty(DrizzleQueryError.prototype, 'params', {
  configurable: true,
  set(this: DrizzleQueryError, params: unknown) {
    this.message = `Failed query: ${this.query}`;
    Object.defineProperty(this, 'params', { value: params, writable: true, configurable: true });
  },
});
