import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { Debt } from '@/shared/db/schema';
import { formatDayMonth } from '@/shared/i18n';
import type { IsoDate } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { makeStyles, useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui/AppText';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { Money } from '@/shared/ui/Money';

import { isOverdue } from '../sort';

interface DebtCardProps {
  debt: Debt;
  today: IsoDate;
  onOpen: (id: string) => void;
  onSettle: (debt: Debt) => void;
}

/**
 * No avatar (CONCEPT.md, Долги): name and amount on top, the note in full, the due line, and a
 * full-width «Долг отдан» / «Долг вернули». Overdue is said in words and with an icon, not only in red.
 */
export const DebtCard = memo(function DebtCard({ debt, today, onOpen, onSettle }: DebtCardProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  const overdue = isOverdue(debt, today);
  const due = debt.dueDate ? formatDayMonth(debt.dueDate) : null;
  const dueText = due ? t(overdue ? 'debt.overdueSince' : 'debt.dueOn', { date: due }) : null;

  return (
    <Card
      onPress={() => onOpen(debt.id)}
      accessibilityLabel={[
        debt.person,
        formatMoney(debt.amountMinor, debt.currency),
        debt.note,
        dueText,
      ]
        .filter(Boolean)
        .join(', ')}
      style={styles.card}
    >
      <View style={styles.top}>
        <AppText variant="bodyLarge" weight="medium" numberOfLines={1} style={styles.person}>
          {debt.person}
        </AppText>
        <Money amountMinor={debt.amountMinor} currency={debt.currency} />
      </View>
      {debt.note ? (
        <AppText variant="body" tone="secondary">
          {debt.note}
        </AppText>
      ) : null}
      {dueText ? (
        <View style={styles.due}>
          <Icon
            name={overdue ? 'alert-circle-outline' : 'calendar-outline'}
            size={16}
            color={overdue ? theme.colors.danger : theme.colors.textMuted}
          />
          <AppText
            variant="footnote"
            tone={overdue ? 'danger' : 'muted'}
            weight={overdue ? 'medium' : undefined}
          >
            {dueText}
          </AppText>
        </View>
      ) : null}
      <View style={styles.action}>
        <Button
          size="compact"
          label={t(debt.direction === 'i_owe' ? 'debt.settleMine' : 'debt.settleTheirs')}
          variant="success"
          icon="check"
          onPress={() => onSettle(debt)}
        />
      </View>
    </Card>
  );
});

const useStyles = makeStyles((t) => ({
  card: { gap: t.spacing.sm },
  top: { flexDirection: 'row', alignItems: 'baseline', gap: t.spacing.md },
  person: { flex: 1, minWidth: 0 },
  due: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.xs + 2 },
  action: { marginTop: t.spacing.sm },
}));
