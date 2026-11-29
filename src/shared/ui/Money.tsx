import { Text } from 'react-native';

import type { CurrencyCode } from '@/shared/lib/currency';
import { formatMoney, formatMoneyParts } from '@/shared/lib/money';

import { AppText } from './AppText';

interface MoneyProps {
  amountMinor: number;
  currency: CurrencyCode;
  /** `amount` for card balances, `body` for list rows. */
  size?: 'amount' | 'body';
  /** «+» for money coming in, «−» for a negative correction; nothing for spending. */
  sign?: '+' | '−';
}

/** An amount in its own currency, with the currency set smaller and muted: «58 350 RSD». */
export function Money({ amountMinor, currency, size = 'amount', sign }: MoneyProps) {
  const parts = formatMoneyParts(amountMinor, currency);
  return (
    <AppText
      variant={size}
      weight="medium"
      numberOfLines={1}
      accessibilityLabel={`${sign ?? ''}${formatMoney(amountMinor, currency)}`}
    >
      {sign}
      {parts.map((part, i) => (
        <Text key={i}>
          {i > 0 ? ' ' : ''}
          {part.isCurrency ? (
            <AppText variant={size === 'amount' ? 'footnote' : 'caption'} tone="muted">
              {part.text}
            </AppText>
          ) : (
            part.text
          )}
        </Text>
      ))}
    </AppText>
  );
}
