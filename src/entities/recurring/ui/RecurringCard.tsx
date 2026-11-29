import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import type { RecurringPayment } from '@/shared/db/schema';
import { formatDayMonth } from '@/shared/i18n';
import { addDays, type IsoDate } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { makeStyles } from '@/shared/theme';
import { AppText } from '@/shared/ui/AppText';
import { Card } from '@/shared/ui/Card';
import { LetterCircle } from '@/shared/ui/LetterCircle';
import { Money } from '@/shared/ui/Money';

interface RecurringCardProps {
  payment: RecurringPayment;
  today: IsoDate;
  onOpen: (id: string) => void;
}

/** Letter circle in the payment's color, name, «Завтра · каждый месяц», one amount. */
export const RecurringCard = memo(function RecurringCard({
  payment,
  today,
  onOpen,
}: RecurringCardProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const soon = payment.nextDate === today || payment.nextDate === addDays(today, 1);
  const date =
    payment.nextDate === today
      ? t('date.today')
      : payment.nextDate === addDays(today, 1)
        ? t('date.tomorrow')
        : formatDayMonth(payment.nextDate);
  const every = t(`recurring.every.${payment.period}`);

  return (
    <Card
      onPress={() => onOpen(payment.id)}
      accessibilityLabel={`${payment.name}, ${date}, ${every}, ${formatMoney(payment.amountMinor, payment.currency)}`}
    >
      <View style={styles.row}>
        <LetterCircle name={payment.name} color={payment.color} />
        <View style={styles.text}>
          <AppText variant="bodyLarge" weight="medium" numberOfLines={1}>
            {payment.name}
          </AppText>
          <AppText variant="footnote" tone="muted" numberOfLines={1}>
            {/* «Сегодня» and «Завтра» are the dates that need attention, so only they get the accent. */}
            <Text style={soon ? styles.soon : undefined}>{date}</Text>
            {` · ${every}`}
          </AppText>
        </View>
        <Money amountMinor={payment.amountMinor} currency={payment.currency} />
      </View>
    </Card>
  );
});

const useStyles = makeStyles((t) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md },
  text: { flex: 1, minWidth: 0, gap: 2 },
  soon: { color: t.colors.accent, fontWeight: t.font.weight.medium },
}));
