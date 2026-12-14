import { router } from 'expo-router';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';

import { walletsQuery } from '@/entities/wallet/queries';
import { db } from '@/shared/db/client';

import { canAddWallet } from './model';
import { usePro } from './usePro';

/**
 * «Новый кошелёк» everywhere it appears: the form, or the Pro screen once a free user has three
 * wallets. `locked` lets the button show the Pro mark before it is tapped.
 */
export function useNewWallet(replace = false) {
  const pro = usePro();
  const { data: wallets } = useLiveQuery(walletsQuery(db));
  const locked = !canAddWallet(wallets.length, pro);
  const open = () => {
    const href = locked ? '/pro' : '/wallet/new';
    if (replace) router.replace(href);
    else router.push(href);
  };
  return { locked, open };
}
