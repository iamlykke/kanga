import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { INCOME_SOURCES } from '@/entities/operation/income';
import { addTopup, setBalance } from '@/entities/operation/repo';
import { useSettings } from '@/entities/settings/store';
import { syncReconcileReminder } from '@/entities/wallet/reconcileSchedule';
import { useWallets } from '@/entities/wallet/useWallets';
import { db } from '@/shared/db/client';
import type { IncomeSource } from '@/shared/db/schema';
import { errorText } from '@/shared/i18n';
import { applyKey, type KeypadKey } from '@/shared/lib/keypad';
import { ensureNotificationPermission } from '@/shared/notifications/permissions';
import {
  formatAmountInput,
  formatDecimalInput,
  formatMoney,
  minorDigits,
  parseAmountInput,
} from '@/shared/lib/money';
import { makeStyles, useTheme } from '@/shared/theme';
import { AmountInput } from '@/shared/ui/AmountInput';
import { AppText } from '@/shared/ui/AppText';
import { Button } from '@/shared/ui/Button';
import { BottomSheet } from '@/shared/ui/BottomSheet';
import { Chip } from '@/shared/ui/Chip';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Icon } from '@/shared/ui/Icon';
import { Keypad } from '@/shared/ui/Keypad';
import { showToast } from '@/shared/ui/Toast';
import { Screen } from '@/shared/ui/Screen';

type Kind = 'topup' | 'balance';

/**
 * «Пополнить» and «Изменить баланс»: the amount on the in-app keypad, like a new expense, with
 * «Сохранить» under it.
 */
export default function WalletAmountScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  const { id, kind, queue } = useLocalSearchParams<{ id: string; kind: Kind; queue?: string }>();
  // «Сверить все»: the wallets to go through, in order; this screen is one of them.
  const queueIds = queue ? queue.split(',') : [];
  const step = queueIds.indexOf(id);
  const nextId = step >= 0 ? queueIds[step + 1] : undefined;
  const { wallets } = useWallets();
  const wallet = wallets.find((w) => w.id === id);
  const isBalance = kind === 'balance';
  const [text, setText] = useState<string | null>(null);
  // The same text as of the last key, not the last render: fast typing gets ahead of the screen,
  // and both the next key and «Сохранить» must see every digit.
  const latest = useRef<string | null>(null);
  const saved = useRef(false);
  const [error, setError] = useState<string>();
  const insets = useSafeAreaInsets();
  const [pickOpen, setPickOpen] = useState(false);
  // Optional: a top-up with a source is income («Пришло за месяц»), without one it isn't.
  const [source, setSource] = useState<IncomeSource | null>(null);

  if (!wallet) {
    return (
      <Screen edges={['bottom']} sheet>
        <EmptyState icon="wallet-outline" title={t('wallet.notFound')} />
      </Screen>
    );
  }

  // Correcting starts from the current balance; a top-up starts empty.
  const startValue = isBalance ? formatAmountInput(wallet.balanceMinor, wallet.currency) : '';
  const value = text ?? startValue;
  const title = isBalance ? t('wallet.reconcileTitle') : t('wallet.topUpTitle');

  const fractionDigits = minorDigits(wallet.currency);
  const decimalMark = formatDecimalInput(1.5).charAt(1);
  const type = (next: string | null) => {
    latest.current = next;
    setText(next);
    setError(undefined);
  };

  // «Станет 61 601 RSD» while topping up; «Было 56 601 RSD» while correcting.
  const typed = parseAmountInput(value, wallet.currency);
  const hint = isBalance
    ? t('wallet.balanceWas', { amount: formatMoney(wallet.balanceMinor, wallet.currency) })
    : typed !== null && typed > 0
      ? t('wallet.balanceWillBe', {
          amount: formatMoney(wallet.balanceMinor + typed, wallet.currency),
        })
      : null;

  const submit = () => {
    if (saved.current) return; // a second tap while the screen is closing
    const entered = latest.current ?? startValue;
    if (entered.trim() === '') return setError('errors.amountRequired');
    // Untouched, the balance is confirmed as it is: the field can't parse a minus.
    const minor =
      isBalance && latest.current === null
        ? wallet.balanceMinor
        : parseAmountInput(entered, wallet.currency);
    if (minor === null) return setError('errors.amountInvalid');
    if (minor === 0 && !isBalance) return setError('errors.amountPositive');
    if (isBalance) {
      setBalance(db, wallet.id, minor);
      // Even an unchanged balance is a reconciliation: the reminder counts from now.
      useSettings.getState().markReconciled();
    } else addTopup(db, wallet.id, minor, source);
    saved.current = true;
    // A short confirmation once the screen closes; a queue confirms once, at its end.
    if (!isBalance) {
      showToast(t('toast.toppedUp'), `+${formatMoney(minor, wallet.currency)} · ${wallet.name}`);
    } else if (!nextId) {
      showToast(
        queueIds.length > 1 ? t('toast.allReconciled') : t('toast.reconciled'),
        queueIds.length > 1
          ? t('toast.walletsCount', { count: queueIds.length })
          : `${wallet.name} · ${formatMoney(minor, wallet.currency)}`,
      );
    }
    if (isBalance && !nextId) {
      // The first reconciliation is when the reminder starts to matter, so that's when we ask.
      void ensureNotificationPermission()
        .then(() => syncReconcileReminder(db))
        .catch((e: unknown) => console.warn('[reconcile] reminder failed', e));
    }
    if (nextId) {
      router.replace(`/wallet/amount/${nextId}?kind=balance&queue=${queue}`);
    } else {
      router.back();
    }
  };

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          title:
            step >= 0 && queueIds.length > 1
              ? t('wallet.reconcileStep', { n: step + 1, total: queueIds.length })
              : isBalance
                ? t('wallet.reconcile')
                : t('wallet.topUp'),
        }}
      />
      <View style={styles.amount}>
        {/* The wallet, switchable without going back (Top Up v2 in kanga-redesign.pen). */}
        <Pressable
          onPress={() => setPickOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={`${title}: ${wallet.name}`}
          style={({ pressed }) => [styles.wallet, pressed && styles.walletPressed]}
        >
          <View style={[styles.dot, { backgroundColor: theme.colors.user[wallet.color].solid }]} />
          <AppText variant="body" weight="medium">
            {wallet.name}
          </AppText>
          <AppText variant="caption" tone="secondary">
            {formatMoney(wallet.balanceMinor, wallet.currency)}
          </AppText>
          <Icon name="chevron-down" size={18} color={theme.colors.textSecondary} />
        </Pressable>
        <AmountInput
          value={value}
          onChangeText={type}
          currency={wallet.currency}
          size="hero"
          keypad
          invalid={error !== undefined}
          accessibilityLabel={title}
        />
        {error ? (
          <AppText variant="footnote" tone="danger" accessibilityLiveRegion="polite">
            {errorText(error)}
          </AppText>
        ) : hint ? (
          <AppText variant="footnote" tone="secondary">
            {hint}
          </AppText>
        ) : null}
        {!isBalance && (
          <View style={styles.sources}>
            <AppText variant="footnote" tone="secondary" weight="medium">
              {t('income.title')}
            </AppText>
            <View style={styles.sourceChips}>
              {INCOME_SOURCES.map((s) => (
                <Chip
                  key={s.id}
                  label={t(`income.sources.${s.id}`)}
                  selected={source === s.id}
                  // Tapping the chosen one again makes it a plain top-up.
                  onPress={() => setSource(source === s.id ? null : s.id)}
                  onSheet
                />
              ))}
            </View>
          </View>
        )}
      </View>
      <BottomSheet visible={pickOpen} title={title} onClose={() => setPickOpen(false)}>
        {wallets.map((w) => (
          <Pressable
            key={w.id}
            onPress={() => {
              setPickOpen(false);
              type(null);
              router.setParams({ id: w.id });
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: w.id === wallet.id }}
            style={({ pressed }) => [styles.option, pressed && styles.walletPressed]}
          >
            <View style={[styles.dot, { backgroundColor: theme.colors.user[w.color].solid }]} />
            <AppText variant="bodyLarge" style={styles.optionName} numberOfLines={1}>
              {w.name}
            </AppText>
            <AppText variant="footnote" tone="secondary">
              {formatMoney(w.balanceMinor, w.currency)}
            </AppText>
            {w.id === wallet.id && <Icon name="check" color={theme.colors.accent} />}
          </Pressable>
        ))}
      </BottomSheet>
      <View style={[styles.panel, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <Keypad
          // The current balance is a starting point: the first key replaces it, backspace edits it,
          // or clears it when negative, as the keypad has no minus.
          onKey={(key: KeypadKey) =>
            type(
              applyKey(
                latest.current ?? (key === 'back' && wallet.balanceMinor >= 0 ? startValue : ''),
                key,
                fractionDigits,
                decimalMark,
              ),
            )
          }
          onClear={() => type('')}
          allowDecimal={fractionDigits > 0}
        />
        <Button label={nextId ? t('wallet.next') : t('common.save')} onPress={submit} />
      </View>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  screen: { flex: 1, backgroundColor: t.colors.surface },
  wallet: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.sm,
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.background,
    marginBottom: t.spacing.sm,
  },
  walletPressed: { backgroundColor: t.colors.surfacePressed },
  dot: { width: 8, height: 8, borderRadius: 4 },
  sources: { alignItems: 'center', gap: t.spacing.sm, marginTop: t.spacing.lg },
  sourceChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: t.spacing.sm,
    paddingHorizontal: t.spacing.lg,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.md,
    minHeight: 52,
    paddingHorizontal: t.spacing.sm,
    borderRadius: t.radius.sm,
  },
  optionName: { flex: 1 },
  // The amount sits in the middle of the free space above the keypad.
  amount: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: t.spacing.sm },
  // Same panel as in the expense form.
  panel: {
    gap: t.spacing.sm,
    paddingTop: 14,
    paddingHorizontal: t.spacing.lg,
    backgroundColor: t.colors.background,
    borderTopLeftRadius: t.radius.xl,
    borderTopRightRadius: t.radius.xl,
  },
}));
