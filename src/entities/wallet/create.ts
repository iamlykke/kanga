import { useSettings } from '@/entities/settings/store';
import type { Db } from '@/shared/db/client';

import { createWallet, liveWalletCount, type NewWallet } from './repo';

/**
 * Creates a wallet. The first wallet's currency becomes the base currency unless the user has
 * already picked one in settings (T035), so a new user in Serbia gets totals in RSD.
 */
export function createWalletFromForm(db: Db, input: NewWallet): string {
  const isFirst = liveWalletCount(db) === 0;
  const id = createWallet(db, input);
  if (isFirst) useSettings.getState().adoptFirstWalletCurrency(input.currency);
  return id;
}
