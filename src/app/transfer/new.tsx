import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { useRates } from '@/entities/rates/store';
import { useSettings } from '@/entities/settings/store';
import { addTransfer } from '@/entities/transfer/repo';
import { TransferForm } from '@/entities/transfer/ui/TransferForm';
import { walletsQuery } from '@/entities/wallet/queries';
import { useWallets } from '@/entities/wallet/useWallets';
import { db } from '@/shared/db/client';
import { EmptyState } from '@/shared/ui/EmptyState';
import { formatMoney } from '@/shared/lib/money';
import { Screen } from '@/shared/ui/Screen';
import { showToast } from '@/shared/ui/Toast';

export default function NewTransferScreen() {
  const { t } = useTranslation();
  const { data: wallets, updatedAt } = useLiveQuery(walletsQuery(db));
  const lastUsedWalletId = useSettings((s) => s.lastUsedWalletId);
  const rates = useRates((s) => s.cache);
  const { wallets: withBalances } = useWallets();
  const balances = new Map(withBalances.map((w) => [w.id, w.balanceMinor]));

  if (updatedAt === undefined) return null; // first read not done yet

  if (wallets.length < 2) {
    return (
      <Screen edges={['bottom']} sheet>
        <EmptyState
          icon="wallet-outline"
          title={t('transfer.needTwoTitle')}
          body={t('transfer.needTwoBody')}
          action={{ label: t('wallet.add'), onPress: () => router.replace('/wallet/new') }}
        />
      </Screen>
    );
  }

  // Money usually leaves the wallet you spend from most, so start there.
  const fromId = wallets.find((w) => w.id === lastUsedWalletId)?.id ?? wallets[0]!.id;
  const toId =
    wallets.find((w) => w.id !== fromId && w.quickPick)?.id ??
    wallets.find((w) => w.id !== fromId)!.id;

  return (
    <Screen edges={['bottom']} sheet>
      <TransferForm
        wallets={wallets}
        balances={balances}
        defaultFromId={fromId}
        defaultToId={toId}
        rates={rates}
        onSubmit={(input) => {
          addTransfer(db, input);
          const to = wallets.find((w) => w.id === input.toWalletId);
          const from = wallets.find((w) => w.id === input.fromWalletId);
          if (from && to) {
            showToast(
              t('toast.transferred'),
              `${formatMoney(input.fromMinor, from.currency)} → ${to.name}`,
            );
          }
          router.back();
        }}
      />
    </Screen>
  );
}
