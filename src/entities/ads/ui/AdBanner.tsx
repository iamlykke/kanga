import { useEffect, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import type { BannerAdSize } from 'yandex-mobile-ads';

import { useSettings } from '@/entities/settings/store';
import { makeStyles, useTheme } from '@/shared/theme';

import { adsSdk, applyAdChoice } from '../sdk';

/** Yandex's demo unit. Replace with the real one (R-M-…) before publishing. */
const AD_UNIT_ID = 'demo-banner-yandex';
const MAX_HEIGHT = 100;

/**
 * An ad in a white card as wide as a tab's content. The card is there while the ad loads, so the
 * rows below don't jump under a finger. Draws nothing in Google Play, before the user
 * answered AdChoiceSheet, or when no ad came. A changed answer loads a new ad with it.
 */
export function AdBanner() {
  const byInterest = useSettings((s) => s.adsByInterest);
  if (byInterest === null) return null;
  return <Banner key={String(byInterest)} byInterest={byInterest} />;
}

function Banner({ byInterest }: { byInterest: boolean }) {
  const theme = useTheme();
  const styles = useStyles();
  const { width: windowWidth } = useWindowDimensions();
  const width = Math.floor(
    windowWidth - 2 * (theme.spacing.lg + theme.spacing.xs + theme.spacing.md),
  );
  const [size, setSize] = useState<BannerAdSize | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    applyAdChoice(byInterest);
    adsSdk?.BannerAdSize.inlineSize(width, MAX_HEIGHT)
      .then((s) => current && setSize(s))
      .catch((e: unknown) => console.warn('[ads] size failed', e));
    return () => {
      current = false;
    };
  }, [width, byInterest]);

  if (!adsSdk || !size || failed) return null;
  return (
    <View style={styles.card}>
      <adsSdk.BannerView
        size={size}
        adRequest={{ adUnitId: AD_UNIT_ID }}
        onAdLoaded={() => __DEV__ && console.log('[ads] loaded')}
        onAdFailedToLoad={({ nativeEvent }) => {
          console.warn('[ads] load failed', nativeEvent.code, nativeEvent.description);
          setFailed(true);
        }}
      />
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  card: {
    alignItems: 'center',
    padding: t.spacing.md,
    borderRadius: t.radius.lg,
    backgroundColor: t.colors.surface,
  },
}));
