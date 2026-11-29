<p align="center">
  <img src="assets/images/icon.png" width="96" alt="Kanga app icon: a pouch with a coin" />
</p>

<h1 align="center">Kanga</h1>

<p align="center">
  A calm, offline-first expense tracker with wallets, recurring payments and debts.<br/>
  React Native · Expo SDK 58 · TypeScript · SQLite
</p>

<p align="center">
  <img src="docs/screenshots/home.png" width="200" alt="Home: month total, category shares, expenses by day" />
  <img src="docs/screenshots/add-expense.png" width="200" alt="Add an expense" />
  <img src="docs/screenshots/wallets.png" width="200" alt="Wallets with balances in their own currencies" />
</p>
<p align="center">
  <img src="docs/screenshots/recurring.png" width="200" alt="Recurring payments with reminders" />
  <img src="docs/screenshots/debts.png" width="200" alt="Debts in both directions" />
  <img src="docs/screenshots/settings.png" width="200" alt="Settings" />
</p>

## What it does

Kanga answers one question — *how much did I spend this month?* — and keeps the money where it
actually lives: in wallets, or "pockets" (a kangaroo's pouch is where the name comes from).

- **Wallets** with their own currency and a balance derived from operations: a personal account
  in dinars, cash in euros. Top up, or correct the balance by hand.
- **Expenses** in a few taps: amount, wallet, category, date, an optional note. The amount field
  opens with the keyboard already up; the last-used wallet is preselected.
- **Home**: the month total in your base currency, a stacked bar of category shares, and the
  month's expenses grouped by day.
- **Categories**: a starter set plus your own, with icons and colours; up to seven favourites
  show as a grid in the expense form.
- **Recurring payments** (subscriptions, rent, internet) that only *remind*: local notifications
  N days before, and the next date moves forward on its own — even after months away.
- **Debts** both ways — «Я должен» / «Мне должны» — with an optional due date; overdue ones go
  first and say so in words, not only in red.
- **Multi-currency**: amounts stay in their own currency everywhere; only totals are converted,
  and then they are marked with «≈». Rates come from a free public API, once a day, cached for
  offline use.

The interface is in Russian; every string goes through typed i18n keys, so English is a new
dictionary away. Everything stays on the device: no accounts, no analytics, no ads
([privacy policy](docs/privacy-policy.md)).

## Engineering notes

A few decisions worth a look:

- **Money is integer minor units.** `1 200,50 €` is stored as `120050`. Parsing user input
  ("1 200,5", "1200.50") is string arithmetic, so no float ever touches a balance. The number of
  minor digits comes from `Intl`, with overrides where everyday use differs (RSD is whole dinars).
- **Balances are derived, never stored.** A wallet's balance is its starting amount plus
  per-kind sums of its operations, computed in SQL and folded in a pure function. Editing or
  deleting an expense can't leave a balance out of sync.
- **Live data without a cache layer.** Screens read with Drizzle's `useLiveQuery` over
  `expo-sqlite`, so every write re-renders exactly the screens that show it.
- **Totals are honest about conversion.** `sumInBase` returns `{ totalMinor, approx, partial }`:
  `approx` adds the «≈», `partial` says some currencies had no rate yet («без учёта других
  валют»).
- **Category shares add up to exactly 100 %** (largest-remainder rounding), with the long tail
  merged into «Другое» so the label never appears twice.
- **Recurring dates keep their anchor day.** A payment on the 31st falls on the 30th in
  April and returns to the 31st in May, instead of drifting to the 28th forever. Three upcoming
  reminders are always scheduled, so they keep coming even if the app isn't opened.
- **Validated boundaries.** Form schemas, persisted settings and the rates API response are all
  parsed with zod; damaged stored data falls back to defaults instead of crashing.
- **Design tokens and accessibility.** Colours, spacing and type come only from theme tokens
  (dark mode is a second token set); text meets WCAG AA, touch targets are ≥ 44 pt, and every
  icon button has a spoken label.

## Stack

| Area | Choice |
|---|---|
| App | Expo SDK 58, React Native 0.88, React 19, TypeScript (strict) |
| Navigation | Expo Router (file-based, typed routes) |
| Data | `expo-sqlite` + Drizzle ORM (schema, migrations, live queries) |
| Settings, rates cache | Zustand + AsyncStorage, validated on load |
| Forms | react-hook-form + zod |
| i18n | i18next with typed keys and Russian plural rules |
| Notifications | `expo-notifications`, local only |
| Keyboard | `react-native-keyboard-controller` (edge-to-edge Android) |
| Tests | Jest (`jest-expo`) — ~200 unit tests on the money, date, period, aggregate and schema logic |

## Project structure

```text
src/
├── app/            Expo Router routes: thin screens only
│   ├── (tabs)/     Траты (home), Кошельки, Регулярные, Долги
│   ├── expense/  wallet/  recurring/  debt/  category/   create and edit modals
│   └── settings/   base currency, «Мои валюты», categories
├── entities/       one folder per domain object
│   └── <entity>/   model.ts (zod + types) · repo.ts (writes) · queries.ts (reads) · ui/
└── shared/
    ├── db/         schema, client, drizzle-kit migrations
    ├── lib/        money, dates, periods, conversion — pure and tested
    ├── ui/         Screen, Card, TotalCard, AmountInput, Segmented, …
    ├── theme/      tokens and ThemeProvider
    ├── i18n/       typed Russian dictionary
    └── notifications/
```

Specs, the data model and the task list that drove the build live in
[`specs/001-expense-tracker-mvp`](specs/001-expense-tracker-mvp); the product concept is in
[`CONCEPT.md`](CONCEPT.md), and the icon's sources and rules in [`design/logo`](design/logo).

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
npm run db:generate  # new migration after changing src/shared/db/schema.ts
```

The app icon and splash only show in a development or production build, not in Expo Go.

## Status

The MVP is feature-complete. Before Google Play: an EAS build configuration and the store
listing. After the MVP: dark theme, English, export and import, and expenses in a currency other
than the wallet's.
