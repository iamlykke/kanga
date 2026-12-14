import { getInstallationTimeAsync } from 'expo-application';

import { useSettings } from '@/entities/settings/store';

import { EARLY_PRO_CUTOFF, qualifiesForEarlyPro } from './model';

/**
 * Gives Pro to an early install. The flag is saved in settings (and in backups), so it outlives
 * the cutoff and a move to a new phone. Once set it is never taken away here.
 */
export async function grantEarlyProIfEligible(cutoff: Date | null = EARLY_PRO_CUTOFF) {
  if (useSettings.getState().earlyPro) return;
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
