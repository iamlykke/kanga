import { useSettings } from '@/entities/settings/store';
import { IS_RUSTORE } from '@/shared/config/store';

/**
 * Whether Pro features are open: always in the RuStore build, which has no Pro; otherwise for early
 * installs (a purchase will join later).
 */
export function usePro(): boolean {
  return useSettings((s) => IS_RUSTORE || s.earlyPro);
}

export function isProNow(): boolean {
  return IS_RUSTORE || useSettings.getState().earlyPro;
}
