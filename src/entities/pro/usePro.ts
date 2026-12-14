import { useSettings } from '@/entities/settings/store';

/** Whether Kanga Pro is on. Today only early installs have it; a purchase will join later. */
export function usePro(): boolean {
  return useSettings((s) => s.earlyPro);
}

export function isProNow(): boolean {
  return useSettings.getState().earlyPro;
}
