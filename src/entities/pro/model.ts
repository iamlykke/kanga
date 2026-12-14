import type { Accent } from '@/shared/theme/tokens';

/**
 * Everyone who installed Kanga before the paid version ships keeps Pro for good. `null` means
 * there is no paid version yet, so every install qualifies. When billing ships, set this to that
 * release's date — and only ever move it later, never earlier, or people lose what they were given.
 */
export const EARLY_PRO_CUTOFF: Date | null = null;

/** Wallets a free user can have; wallets already beyond the limit are kept. */
export const FREE_WALLET_LIMIT = 3;

/** «Акцентный цвет» options open to everyone; the rest come with Pro. */
export const FREE_ACCENTS: readonly Accent[] = ['clay', 'violet', 'brown'];

/** Whether an install at `installedAt` is early enough for free Pro. Unknown time: no. */
export function qualifiesForEarlyPro(installedAt: Date | null, cutoff: Date | null): boolean {
  if (cutoff === null) return true;
  if (installedAt === null || Number.isNaN(installedAt.getTime())) return false;
  return installedAt.getTime() < cutoff.getTime();
}

/** «Новый кошелёк» opens the form, or the Pro screen once a free user has reached the limit. */
export function canAddWallet(liveWallets: number, pro: boolean): boolean {
  return pro || liveWallets < FREE_WALLET_LIMIT;
}

export function isAccentOpen(accent: Accent, pro: boolean): boolean {
  return pro || FREE_ACCENTS.includes(accent);
}

/** The accent to draw: a Pro colour without Pro (say, from an edited backup) falls back. */
export function effectiveAccent(accent: Accent, pro: boolean): Accent {
  return isAccentOpen(accent, pro) ? accent : 'clay';
}
