# Kanga Pro — first chunk (no billing yet)

**Why.** Kanga needs a paid tier for people with several banks, currencies and cash, without taking
anything away from the people who use it today.

## What is free and what is Pro

| Free | Pro (one-time purchase) |
|------|-------------------------|
| Expenses, income, transfers, categories, reconciliation and its reminder, recurring payments, debts | Unlimited wallets |
| Up to 3 wallets in any currencies; wallets already beyond 3 are kept | Statistics for 6 and 12 months |
| Statistics for 3 months | Weekly auto-backup to a folder |
| Manual backup and restore; PIN/fingerprint login (later) | 5 more accent colours (green, blue, berry, graphite, mustard) |

CSV export and budgets are postponed.

## Early users get Pro for good

- Every install made before the paid version ships gets Pro forever (`entities/pro/model.ts`,
  `EARLY_PRO_CUTOFF`). It is `null` while there is no paid version, so every install qualifies.
  When billing ships, set it to that release's date; only ever move it later.
- The install time comes from `expo-application` `getInstallationTimeAsync()`; checked once at
  startup, before the first screen.
- The result is saved as `earlyPro` in settings and goes into backups, so Pro survives a phone
  change. A restore never turns it off. Hand-editing a backup to get Pro is an accepted risk.

## Approaches considered

1. **Install date (chosen).** No server, no accounts; friends and early users get Pro without doing
   anything.
2. Promo codes. Needs a way to hand out and check codes; more work for the same result now.
3. "First 100 users". Needs a server to count installs; Kanga has none.

## UI (kanga-redesign.pen, «Pro v3», «… в Pro», «Settings v3 — строка Pro»)

- Screen `/pro`: what Pro gives. Without Pro: «Покупка — скоро» as plain text, not a button;
  with Pro: «✓ Pro у вас навсегда».
- Settings: with Pro, a dark «Kanga Pro» card at the top that only informs (no chevron, no
  button shapes); without, a row that opens `/pro`.
- Locks for free users: «Новый кошелёк» and the wallets tab «+» at 3 wallets, «Полгода»/«Год» in
  statistics, the auto-backup switch, Pro colours. Each shows a lock and opens `/pro` on tap.
- Copy addresses the user as «вы», plainly, without pathos.

## Left for later

Billing (RuStore Pay and Google Play Billing) adds a purchase flag next to `earlyPro`; `usePro()`
and `isProNow()` are the only places that decide.
