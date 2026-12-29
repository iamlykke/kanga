import { getInstallationTimeAsync } from 'expo-application';

import { useSettings } from '@/entities/settings/store';
import { IS_RUSTORE } from '@/shared/config/store';

import { EARLY_PRO_CUTOFF, qualifiesForEarlyPro } from './model';

/**
 * Gives Pro to an early install. The flag is saved in settings (and in backups), so it outlives
 * the cutoff and a move to a new phone. Once set it is never taken away here. Never set in the
 * RuStore build: a backup from there would bring free Pro to Google Play.
 */
export async function grantEarlyProIfEligible(cutoff: Date | null = EARLY_PRO_CUTOFF) {
  if (IS_RUSTORE || useSettings.getState().earlyPro) return;
  let installedAt: Date | null = null;
  if (cutoff !== null) {
    try {
      installedAt = await getInstallationTimeAsync();
    } catch (e) {
      console.warn('[pro] install time unavailable', e);
    }
  }
  if (qualifiesForEarlyPro(installedAt, cutoff)) useSettings.getState().setEarlyPro(true);
}
