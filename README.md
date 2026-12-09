<p align="center">
  <img src="assets/images/icon.png" width="96" alt="Kanga app icon: a pouch with a coin" />
</p>

<h1 align="center">Kanga</h1>

<p align="center">
  A calm, offline-first expense tracker with wallets, income, recurring payments and debts.<br/>
  React Native · Expo SDK 58 · TypeScript · SQLite
</p>

<p align="center">
  <img src="docs/screenshots/home.png" width="200" alt="Home: the month total with a comparison to last month, income, top categories and expenses by day" />
  <img src="docs/screenshots/add-expense.png" width="200" alt="Add an expense: big amount, in-app keypad, wallet and category pills" />
  <img src="docs/screenshots/wallets.png" width="200" alt="Wallets: total money with top-up and transfer, wallets in their own currencies" />
</p>
<p align="center">
  <img src="docs/screenshots/recurring.png" width="200" alt="Recurring payments: monthly total, auto-debited and manual payments" />
  <img src="docs/screenshots/debts.png" width="200" alt="Debts in both directions with due dates" />
  <img src="docs/screenshots/settings.png" width="200" alt="Settings: currencies, categories, accent colour, language, reminders" />
</p>

## What it does

Kanga answers one question — *how much did I spend this month?* — and keeps the money where it
actually lives: in wallets, or "pockets" (a kangaroo's pouch is where the name comes from).

- **Home** shows one month at a time; the title is a month switcher (a year row appears only
  once there are expenses from earlier years). A dark card holds the month total in the base
  currency, a comparison with the previous month up to the same day ("12% less than in
  October", green or red) and the income that came in. Below: the three biggest categories with
  their share and amount (the full breakdown under "All"), then the month's expenses by day.
- **Expenses** in a few taps on a white sheet: a big amount typed on an in-app keypad (always on
  screen, with haptic ticks), wallet pills, category pills, an optional note, and the date in
  the header. Paying abroad: "Paid in another currency" converts at the cached rate plus the
  wallet's card fee, and the amount stays editable.
- **Wallets** with their own currency and a balance derived from operations: a personal account
  in dinars, cash in euros. Top up (with a "Will be …" preview), correct the balance, or transfer
  between wallets — two cards, "Debit" and "Credit", with a swap button and a suggested
  cross-currency amount.
- **Income**: a top-up can be marked with its source — salary, freelance, refund, gift, other.
  Marked top-ups count towards "Came in this month"; an unmarked one (cash from an ATM) doesn't.
- **Recurring payments** are either *debited by themselves* (Spotify: on its date the expense
  is recorded from the chosen wallet and category, every missed charge on its own date, converted
  with the wallet's fee) or *paid by hand* (rent: a reminder only). Local notifications N days
  before; the next date moves forward on its own, even after months away.
- **Debts** both ways — "I owe" / "Owed to me" — with an optional due date ("No due date",
  "In a week" or a date of your own); overdue ones go first and say so in words, not only in red.
- **Categories**: a starter set plus your own, with icons and colours; up to seven favourites
  show directly in the expense form, the rest under "More".
- **Multi-currency**: amounts stay in their own currency everywhere, always written number first
  ("1 200 RSD", "12,99 €"); only totals are converted, and then they are marked with "≈". Rates
  come from a free public API once a day and are cached for offline use.

The interface is in Russian and English (follows the system by default, switchable in
settings). Everything stays on the device: no accounts, no analytics, no ads
([privacy policy](docs/privacy-policy.md)).

## Design

The v2 redesign is documented as mockups in [`kanga-redesign.pen`](kanga-redesign.pen) and as
rules in [`CONCEPT.md`](CONCEPT.md):

- Onest typeface, a neutral light background, near-black text, and one dark card per tab with
  the single number that matters; the number rolls up to its new value.
- Terracotta accent from the app icon by default (violet and brown are options).
- A floating capsule tab bar with a round "+" beside it that adds whatever the open tab is about.
- Modal forms are white sheets with grey borderless fields; selected chips are solid ink;
  buttons are pills. Empty states show the Kanga mark.
- Platform details: an inline calendar in a sheet on iOS and the system date dialog on Android;
  on Android, modal headers are drawn inside the page so the sheet slides as one piece.

## Engineering notes

A few decisions worth a look:

- **Money is integer minor units.** `1 200,50 €` is stored as `120050`. Parsing user input
  ("1 200,5", "1200.50") is string arithmetic, so no float ever touches a balance. Formatting
  builds "number + currency" itself instead of relying on `Intl` currency patterns, which put
  the symbol first in some locales and on some Android builds.
- **Balances are derived, never stored.** A wallet's balance is its starting amount plus
  per-kind sums of its operations, computed in SQL and folded in a pure function. Editing or
  deleting an expense can't leave a balance out of sync.
- **Auto-debits can't double-charge.** Due charges are planned by a pure, tested function and
  written in one transaction that re-reads the payment first, so overlapping foreground syncs
  record each charge once. Without a rate for a foreign-currency payment it waits rather than
  skipping a charge.
- **Live data without a cache layer.** Screens read with Drizzle's `useLiveQuery` over
  `expo-sqlite`, so every write re-renders exactly the screens that show it.
- **Totals are honest about conversion.** `sumInBase` returns `{ totalMinor, approx, partial }`:
  `approx` adds the "≈", `partial` says some currencies had no rate yet.
- **Category shares add up to exactly 100%** (largest-remainder rounding), with the long tail
  merged into "Other" so the label never appears twice.
- **Recurring dates keep their anchor day.** A payment on the 31st falls on the 30th in April and
  returns to the 31st in May, instead of drifting to the 28th forever. Three upcoming reminders
  are always scheduled, so they keep coming even if the app isn't opened.
- **Migrations are checked by hand.** drizzle-kit's table rebuilds copy columns the old table
  lacks and qualify CHECKs with the temporary table name; each generated migration is fixed and
  tested against a copy of a real database before it ships.
- **Validated boundaries.** Form schemas, persisted settings and the rates API response are all
  parsed with zod; damaged stored data falls back to defaults instead of crashing.
- **Design tokens and accessibility.** Colours, spacing and type come only from theme tokens
  (dark mode will be a second token set); text meets WCAG AA (checked in tests), touch targets
  are ≥ 44 pt, every icon button has a spoken label, and motion respects "Reduce motion".

## Stack

| Area | Choice |
|---|---|
| App | Expo SDK 58, React Native 0.88, React 19 with the React Compiler, TypeScript (strict) |
| Navigation | Expo Router (file-based, typed routes) |
| Data | `expo-sqlite` + Drizzle ORM (schema, migrations, live queries) |
| Settings, rates cache | Zustand + AsyncStorage, validated on load |
| Forms | react-hook-form + zod |
| i18n | i18next with typed keys, Russian and English, Russian plural rules |
| UI | Onest (`@expo-google-fonts/onest`), `expo-haptics`, `@react-native-community/datetimepicker` |
| Notifications | `expo-notifications`, local only |
| Keyboard | `react-native-keyboard-controller` (edge-to-edge Android) |
| Tests | Jest (`jest-expo`) — about 300 tests on money, dates, periods, aggregates, auto-debits, schemas, theme contrast and the expense form |

## Project structure

```text
src/
├── app/            Expo Router routes: thin screens only
│   ├── (tabs)/     Spending (home), Wallets, Recurring, Debts
│   ├── expense/  wallet/  transfer/  recurring/  debt/  category/   create and edit sheets
│   └── settings/   base currency, "My currencies", categories
├── entities/       one folder per domain object
│   └── <entity>/   model.ts (zod + types) · repo.ts (writes) · queries.ts (reads) · ui/
└── shared/
    ├── db/         schema, client, drizzle-kit migrations
    ├── lib/        money, dates, periods, conversion, keypad — pure and tested
    ├── ui/         Screen, TotalCard, Keypad, TabBar, Chip, MonthPicker, BottomSheet, …
    ├── theme/      tokens and ThemeProvider
    ├── i18n/       typed Russian and English dictionaries
    └── notifications/
```

What comes next is in the roadmap, [`docs/ROADMAP.md`](docs/ROADMAP.md) (in Russian).
The specs, data model and task list that drove the first version live in
[`specs/001-expense-tracker-mvp`](specs/001-expense-tracker-mvp); the product concept and the
current design rules are in [`CONCEPT.md`](CONCEPT.md) (in Russian), and the icon's sources and
rules in [`design/logo`](design/logo).

## Running it

Requirements: Node 20+, and the Expo Go app (SDK 58) on a phone or a simulator.

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go (Android) or the Camera app (iOS), or press `i` / `a` for a
simulator.

Other scripts:

```bash
npm test             # unit tests
npm run typecheck    # tsc --noEmit
npm run lint         # expo lint
npm run db:generate  # new migration after changing src/shared/db/schema.ts (then review it)
```

The app icon and splash only show in a development or production build, not in Expo Go.

## Building

Builds run on EAS ([`eas.json`](eas.json)):

```bash
npx eas-cli@latest build -p android --profile preview      # installable APK
npx eas-cli@latest build -p android --profile production   # Play Store app bundle
```

## Status

Feature-complete for personal use: wallets with one-tap reconciliation, transfers, expenses in
any currency, income, recurring payments with auto-debit, debts, Russian and English. Next up:
statistics (spec [`002-statistics`](specs/002-statistics)), then backup and the Google Play
release — see the [roadmap](docs/ROADMAP.md).
