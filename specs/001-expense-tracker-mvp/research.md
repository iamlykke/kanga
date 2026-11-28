# Research: Expense tracker MVP

All Technical Context unknowns are resolved below. Versions were checked on 2026-11-28
against `expo@58.1.0/bundledNativeModules.json` and npm.

## 1. Expo SDK version

- **Decision**: Expo SDK 58 (`expo` 58.1.0, React Native 0.88.1). Packages are installed with
  `npx expo install` so they match the SDK.
- **Rationale**: the latest stable SDK, and Expo Go on the Play Store tracks it.
- **Alternatives**: SDK 57 has fewer fixes and no benefit.

## 2. Exchange rates source

- **Decision**: `https://open.er-api.com/v6/latest/{BASE}`. It is free, needs no key, covers
  166 currencies including RSD and RUB, and updates daily. The app requires attribution
  ("Rates by Exchange Rate API"), shown under Settings → About.
- **Rationale**: the only keyless source found that covers RSD. Checked live: EUR→RSD 117.62,
  EUR→RUB 90.17.
- **Alternatives**: Frankfurter (ECB) has no RSD or RUB. Keyed APIs (Open Exchange Rates,
  Fixer) would put an API key into the app bundle.
- **Caching**: fetch at most once per 24 h when online, store `{ base, rates, fetchedAt }`,
  keep the last good copy forever. With no cache at all, totals include only amounts already in
  the base currency, plus the caption «без учёта других валют» (spec edge case).

## 3. Money representation

- **Decision**: integer minor units (`amountMinor: number`) plus an ISO 4217 code. Digits per
  currency come from `Intl.NumberFormat(..., { style: 'currency' }).resolvedOptions()`;
  RSD is displayed with 0 fraction digits, as people write it.
- **Rationale**: avoids float drift (0.1 + 0.2) and makes SC-002 (balances always add up) exact.
- **Alternatives**: floats are simpler but drift; decimal libraries are heavier than needed.

## 4. Wallet balance

- **Decision**: the balance is derived: `initialMinor + Σ top-ups + Σ adjustments − Σ expenses`.
  "Set balance manually" writes an `adjustment` operation with the delta.
- **Rationale**: editing or deleting an expense can never desync the balance; easy to test.
- **Alternatives**: a mutable `balance` field updated on every change is error-prone with
  edits and deletes.

## 5. State and persistence (revised 2026-11-28, approved by the owner)

- **Decision**: domain data in SQLite via `expo-sqlite` (~58.0.18) and Drizzle ORM (0.45).
  The schema lives in `src/shared/db/schema.ts`, `drizzle-kit generate` produces SQL
  migrations, and `useMigrations` applies them on start behind the splash screen. Screens read
  with Drizzle's `useLiveQuery` (the database is opened with `enableChangeListener: true`), so
  there is no domain cache in Zustand. Settings and the rates cache stay in two small Zustand
  `persist` stores over AsyncStorage.
- **Rationale**: an expense tracker only grows. At about 10 expenses a day that is 3 650 rows
  a year (~0.7 MB). Size is not the issue; the access pattern is. A JSON blob in AsyncStorage is
  parsed whole on start and rewritten whole on every save. SQLite writes one row and reads only
  the current month. Drizzle gives TS-typed queries and versioned migrations, which also reads
  well in interviews. Works in Expo Go.
- **Alternatives**: Zustand + AsyncStorage for everything is simpler for the first months but
  degrades with years of history, and migrating users' data off it later is costly. MMKV needs
  a dev build (Principle VI). Raw `expo-sqlite` without an ORM means untyped SQL strings.

## 6. Recurring reminders

- **Decision**: schedule local notifications with `expo-notifications` date triggers at 10:00
  local time, `remindDaysBefore` days before each of the next 3 occurrences. On app start and
  on return to the foreground, roll overdue `nextDate`s forward to the nearest future
  occurrence and reschedule. Notification ids are stored per payment.
- **Rationale**: reminders keep coming for three periods even if the app is not opened, and
  this stays far below Android's alarm limits.
- **Month-end rule**: a payment anchored on the 31st falls on the last day of shorter months.
  The anchor day is stored separately (`anchorDay`) so that February does not permanently move
  the payment to the 28th.
- **Expo Go note**: since SDK 53, Expo Go on Android dropped remote push only; local
  scheduled notifications still work.

## 7. Localization

- **Decision**: `i18next` + `react-i18next`, a single `ru` resource with typed keys
  (`as const` object plus module augmentation, so `t('wallet.create')` is checked at compile
  time). `expo-localization` is wired in but always resolves to `ru` in the MVP.
- **Rationale**: the industry standard, interview-friendly; adding `en.ts` later is one file.
- **Alternatives**: a hand-rolled `t()`, which is smaller but weaker on plurals, so «1 платёж /
  2 платежа» would need custom code.

## 8. Theming

- **Decision**: a `tokens.ts` light palette (surfaces, text, accent, eight user colors with a
  tint and a solid step) exposed by `ThemeProvider` / `useTheme()`. Components never contain
  color literals; an ESLint rule (`no-restricted-syntax` on hex strings in `ui/` and `app/`)
  guards it.
- **Rationale**: a dark theme later means a second token object only.

## 9. Forms

- **Decision**: `react-hook-form` with `zodResolver`. Schemas sit next to each entity model and
  are reused to validate AsyncStorage state in `migrate` (settings, rates).
- **Rationale**: one source of truth for validation; FR-011 (amount > 0) is a schema rule.

## 10. Testing

- **Decision**: `jest-expo` preset. Unit-test everything in `src/shared/lib` and entity
  selectors (month totals, category shares, overdue debts, roll-forward). Component-test the
  expense form (validation message, default wallet, save) with `@testing-library/react-native`.
- **Rationale**: domain math is where bugs hide; Principle V asks for tests on it.

## 12. Moving to a new phone

- **Decision**: in the MVP, rely on Android Auto Backup (`android.allowBackup: true`). It copies
  app data, the SQLite file included, into the user's own Google account and restores it when
  the app is installed on a new phone with the same account (limit 25 MB). It is disclosed in
  the privacy policy. After the MVP: «Сохранить копию» / «Восстановить» (a full backup file) and
  a CSV export for a chosen period.
- **Rationale**: zero code, keeps Principle I (no server of our own).
- **Alternatives**: accounts with cloud sync need a backend and break Principle I, so they are
  out of scope.

## 11. Category share bar

- **Decision**: computed in a selector. Shares are rounded so they sum to 100% (largest
  remainder). More than five categories collapse into «Другое». Built from plain Views, no
  chart library.
- **Rationale**: a chart library is unnecessary for one bar.
