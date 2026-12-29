import { expect, it } from '@jest/globals';
import { DrizzleQueryError } from 'drizzle-orm/errors';

import './privateErrors';

it('keeps what the user entered out of the message and the stack', () => {
  const error = new DrizzleQueryError('insert into wallets values (?, ?)', ['Заначка', 98765]);
  expect(error.message).toBe('Failed query: insert into wallets values (?, ?)');
  expect(error.stack).not.toMatch(/Заначка|98765/);
  expect(error.params).toEqual(['Заначка', 98765]);
});
