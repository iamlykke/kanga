import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Switch, View } from 'react-native';

import { usePro } from '@/entities/pro/usePro';
import { ProPill } from '@/entities/pro/ui/ProPill';
import { useSettings } from '@/entities/settings/store';
import { db } from '@/shared/db/client';
import { formatDayMonth } from '@/shared/i18n';
import { addDays, dayLabel, today, toIsoDate } from '@/shared/lib/dates';
import { makeStyles, useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui/AppText';
import { BottomSheet } from '@/shared/ui/BottomSheet';
import { Button } from '@/shared/ui/Button';
import { useConfirm } from '@/shared/ui/ConfirmDialog';
import { Icon, type IconName } from '@/shared/ui/Icon';
import { SettingsGroup } from '@/shared/ui/SettingsRow';

import { BACKUP_EVERY_DAYS, backupSummary, type Backup } from '../format';
import {
  canUseFolder,
  pickBackupFile,
  pickBackupFolder,
  restoreBackup,
  shareBackup,
} from '../service';

/** «Резервная копия» in settings (spec 003, mockup «Backup Settings v3»). */
export function BackupSection() {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  const { alert, dialog } = useConfirm();
  const dir = useSettings((s) => s.backupDirUri);
  const auto = useSettings((s) => s.autoBackup);
  const last = useSettings((s) => s.lastBackupAt);
  const error = useSettings((s) => s.backupError);
  const setBackup = useSettings((s) => s.setBackup);
  const pro = usePro();
  const [pending, setPending] = useState<Backup | null>(null);
  const [busy, setBusy] = useState(false);

  const todayDate = today();
  const lastDate = last ? toIsoDate(new Date(last)) : null;
  const when = (d: string) => {
    const label = dayLabel(d as never, todayDate);
    if (label.kind === 'today') return t('date.today').toLocaleLowerCase();
    if (label.kind === 'yesterday') return t('date.yesterday').toLocaleLowerCase();
    return formatDayMonth(d as never);
  };

  // The status line on top: an error, or when the last and the next copy are.
  const status: { icon: IconName; tone: 'ok' | 'bad' | 'idle'; title: string; hint: string } =
    error && canUseFolder
      ? {
          icon: 'folder-alert-outline',
          tone: 'bad',
          title: t('backup.noAccess'),
          hint: t('backup.noAccessHint'),
        }
      : {
          icon: lastDate ? 'shield-check-outline' : 'shield-outline',
          tone: lastDate ? 'ok' : 'idle',
          title: lastDate ? t('backup.last', { when: when(lastDate) }) : t('backup.never'),
          hint: !canUseFolder
            ? t('backup.footnote')
            : !pro
              ? t('backup.nextOff')
              : !dir
                ? t('backup.noFolder')
                : !auto
                  ? t('backup.nextOff')
                  : t('backup.next', {
                      date: formatDayMonth(
                        lastDate ? addDays(lastDate as never, BACKUP_EVERY_DAYS) : todayDate,
                      ),
                    }),
        };

  const run = async (job: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    try {
      await job();
    } finally {
      setBusy(false);
    }
  };

  const chooseFolder = () => run(() => pickBackupFolder(db));

  const startRestore = () =>
    run(async () => {
      const result = await pickBackupFile();
      if (!result) return;
      if (result.ok) return setPending(result.backup);
      const body =
        result.reason === 'notKanga'
          ? t('backup.errorNotKanga')
          : result.reason === 'newer'
            ? t('backup.errorNewer')
            : t('backup.errorDamaged');
      alert(t('backup.errorTitle'), body);
    });

  const confirmRestore = () =>
    run(async () => {
      if (!pending) return;
      const backup = pending;
      setPending(null);
      try {
        await restoreBackup(db, backup);
        router.navigate('/');
      } catch (e) {
        console.warn('[backup] restore failed', e);
        alert(t('backup.errorTitle'), t('backup.errorRestore'));
      }
    });

  const summary = pending ? backupSummary(pending) : null;
  const badgeBg = {
    ok: theme.colors.successTint,
    bad: theme.colors.dangerTint,
    idle: theme.colors.surfaceMuted,
  }[status.tone];
  const badgeFg = {
    ok: theme.colors.success,
    bad: theme.colors.danger,
    idle: theme.colors.textSecondary,
  }[status.tone];

  return (
    <>
      <SettingsGroup title={t('backup.group')}>
        <Pressable
          onPress={status.tone === 'bad' ? chooseFolder : undefined}
          disabled={status.tone !== 'bad'}
          accessibilityRole={status.tone === 'bad' ? 'button' : undefined}
          style={styles.status}
        >
          <View style={[styles.badge, { backgroundColor: badgeBg }]}>
            <Icon name={status.icon} size={18} color={badgeFg} />
          </View>
          <View style={styles.text}>
            <AppText
              variant="bodyLarge"
              weight="medium"
              style={status.tone === 'bad' ? { color: theme.colors.danger } : undefined}
            >
              {status.title}
            </AppText>
            <AppText variant="footnote" tone="secondary">
              {status.hint}
            </AppText>
          </View>
        </Pressable>
        <View style={styles.divider} />

        {canUseFolder && (
          <>
            <Pressable
              // Without Pro the row explains itself on the Pro screen instead of switching.
              onPress={() => (pro ? setBackup({ autoBackup: !auto }) : router.push('/pro'))}
              accessibilityRole={pro ? 'switch' : 'button'}
              accessibilityState={pro ? { checked: auto } : undefined}
              accessibilityLabel={pro ? undefined : `${t('backup.auto')}, ${t('pro.locked')}`}
              style={({ pressed }) => [styles.row, !pro && pressed && styles.pressed]}
            >
              <Icon name="calendar-sync-outline" size={22} color={theme.colors.textSecondary} />
              <View style={styles.text}>
                <AppText variant="bodyLarge">{t('backup.auto')}</AppText>
                <AppText variant="footnote" tone="secondary">
                  {t('backup.autoHint')}
                </AppText>
              </View>
              {pro ? (
                <Switch
                  value={auto}
                  onValueChange={(v) => setBackup({ autoBackup: v })}
                  trackColor={{ false: theme.colors.borderStrong, true: theme.colors.accent }}
                  thumbColor={theme.colors.surface}
                  importantForAccessibility="no"
                />
              ) : (
                <ProPill />
              )}
            </Pressable>
            <Pressable
              onPress={chooseFolder}
              accessibilityRole="button"
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <Icon name="folder-outline" size={22} color={theme.colors.textSecondary} />
              <AppText variant="bodyLarge" style={styles.text}>
                {t('backup.folder')}
              </AppText>
              <AppText variant="body" tone="muted">
                {dir && !error ? t('backup.folderChosen') : t('backup.folderNone')}
              </AppText>
              <Icon name="chevron-right" size={22} color={theme.colors.textMuted} />
            </Pressable>
            <View style={styles.divider} />
          </>
        )}

        <Pressable
          onPress={() => run(() => shareBackup(db))}
          accessibilityRole="button"
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        >
          <Icon name="export-variant" size={22} color={theme.colors.accent} />
          <AppText variant="bodyLarge" weight="medium" tone="accent" style={styles.text}>
            {t('backup.now')}
          </AppText>
        </Pressable>
        <Pressable
          onPress={startRestore}
          accessibilityRole="button"
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        >
          <Icon name="history" size={22} color={theme.colors.textSecondary} />
          <AppText variant="bodyLarge" style={styles.text}>
            {t('backup.restore')}
          </AppText>
        </Pressable>
      </SettingsGroup>
      {canUseFolder && (
        <AppText variant="footnote" tone="secondary" style={styles.footnote}>
          {t('backup.footnote')}
        </AppText>
      )}

      <BottomSheet
        visible={pending !== null}
        title={t('backup.restoreTitle')}
        onClose={() => setPending(null)}
      >
        {summary && (
          <View style={styles.sheet}>
            <View style={styles.info}>
              {[
                [
                  t('backup.restoreFrom'),
                  `${formatDayMonth(toIsoDate(new Date(summary.createdAt)))} ${new Date(summary.createdAt).getFullYear()}`,
                ],
                [t('backup.restoreWallets'), String(summary.wallets)],
                [t('backup.restoreOps'), String(summary.operations)],
                [t('backup.restoreRecurring'), String(summary.recurring)],
              ].map(([label, value]) => (
                <View key={label} style={styles.infoRow}>
                  <AppText variant="body" tone="secondary">
                    {label}
                  </AppText>
                  <AppText variant="body" weight="semibold">
                    {value}
                  </AppText>
                </View>
              ))}
            </View>
            <AppText variant="body" tone="secondary">
              {t('backup.restoreWarning')}
            </AppText>
            <Button
              label={t('backup.restoreConfirm')}
              variant="destructive"
              onPress={confirmRestore}
            />
            <Button
              label={t('common.cancel')}
              variant="secondary"
              onPress={() => setPending(null)}
            />
          </View>
        )}
      </BottomSheet>
      {dialog}
    </>
  );
}

const useStyles = makeStyles((t) => ({
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: t.spacing.lg,
    paddingVertical: 14,
  },
  badge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: 2 },
  divider: { height: 1, backgroundColor: t.colors.border, marginHorizontal: t.spacing.lg },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.md,
    minHeight: 56,
    paddingHorizontal: t.spacing.lg,
    paddingVertical: t.spacing.sm,
  },
  pressed: { backgroundColor: t.colors.surfacePressed },
  footnote: { paddingHorizontal: t.spacing.xs, marginTop: -t.spacing.sm },
  sheet: { gap: t.spacing.lg },
  info: { backgroundColor: t.colors.background, borderRadius: 18, padding: t.spacing.lg, gap: 10 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between' },
}));
