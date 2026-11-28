# Implementation Plan: Expense tracker with wallets (MVP)

**Branch**: `001-expense-tracker-mvp` | **Date**: 2026-11-28 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-expense-tracker-mvp/spec.md`

## Summary

A local-only Android app for tracking expenses by wallet. Wallets hold balances in their own
currency, expenses are deducted from a chosen wallet, categories are starter plus custom,
recurring payments only remind, and debts go both ways. Totals are converted into the user's
base currency with cached daily rates and shown with "≈".

Technical approach: Expo (SDK 58) with Expo Router tabs and modal forms. Domain data lives
in an on-device SQLite database (`expo-sqlite`) accessed through Drizzle ORM, with typed
schema, generated migrations and `useLiveQuery` so screens re-render when rows change.
Settings and the rates cache live in small Zustand stores persisted to AsyncStorage.
Balances are derived from an operations table rather than stored mutable numbers. All domain math (money in minor units,
period shifting, monthly totals, conversion) sits in pure, unit-tested functions. UI reads
strings through i18next keys (Russian only) and colors through theme tokens (light only),
so English and a dark theme can be added later without touching screens.

## Technical Context

**Language/Version**: TypeScript in strict mode (the version pinned by the SDK 58 template)

**Primary Dependencies** (versions from SDK 58 `bundledNativeModules.json`, added with
`npx expo install`):
- `expo` 58.1, React Native 0.88, `expo-router` ~58.0
- `expo-sqlite` ~58.0, `drizzle-orm` 0.45 (runtime), `drizzle-kit` 0.31 and
  `babel-plugin-inline-import` (dev, to bundle `.sql` migrations)
- `zustand` 5 (`persist` middleware) and `@react-native-async-storage/async-storage` 2.2,
  for settings and the rates cache only
- `react-hook-form` 7, `zod` 4, `@hookform/resolvers`
- `date-fns` 4
- `expo-notifications` ~58.1 (local only)
- `react-native-reanimated` 4.7 with `react-native-worklets`
- `i18next` and `react-i18next`, `expo-localization`
- `@react-native-community/datetimepicker`, `expo-crypto` (UUIDs)

**Storage**: SQLite file `expense-tracker.db` (tables per data-model.md, Drizzle migrations
run on start); AsyncStorage keys `et.settings.v1` and `et.rates.v1` for settings and rates.
The SQLite file and AsyncStorage are included in Android Auto Backup (`allowBackup`).

**Testing**: `jest-expo` and `@testing-library/react-native`. Unit tests for `src/shared/lib`
and entity selectors; a few component tests for forms (validation, submit)

**Target Platform**: Android 10+ via Expo Go during development; AAB via EAS Build for
Google Play

**Project Type**: mobile app (single Expo project, no backend)

**Performance Goals**: 60 fps scrolling for lists of up to 2 000 expenses (FlatList,
memoized rows); an expense can be saved within 10 s of opening the app (SC-001)

**Constraints**: fully offline except a once-a-day exchange-rate fetch; no user data leaves
the device; every dependency must run in Expo Go

**Scale/Scope**: one user; about 20 wallets, 50 categories, 50 recurring payments, 100 debts
and a few thousand expenses; 4 tabs, 4 creation/edit forms, 3 settings screens

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How the plan complies |
|-----------|--------|-----------------------|
| I. Local-Only Data | PASS | On-device SQLite and AsyncStorage; the single network call is the public rates endpoint, cached, with offline fallback. Android Auto Backup copies data only into the user's own Google account and is disclosed in the privacy policy |
| II. Design Before Code | PASS | All MVP screens approved (see CONCEPT.md); code starts only after `/speckit-tasks` and the owner's go-ahead |
| III. Calm Screens | PASS | Selectors return one total per card; list rows render one amount; shares as percentages |
| IV. Currency Honesty | PASS | Expense currency = wallet currency (enforced in schema); conversion only in total selectors, prefixed "≈" when any amount was converted |
| V. Interview-Grade TypeScript | PASS | Strict mode; `src/app/` thin routes, `src/entities/*`, `src/shared/*`; pure domain functions with tests; zod schemas for forms; Drizzle-typed schema with generated migrations |
| VI. Expo Go Compatibility | PASS | Every package is in SDK 58's bundled list (`expo-sqlite` included) or pure JS; local notifications still work in Expo Go on Android (only remote push was removed) |
| VII. Accessible by Default | PASS | Shared `Pressable` primitives enforce 44 pt hit areas; icon buttons take `accessibilityLabel`; overdue state uses icon + text |
| Constraints: i18n and theme | PASS | `t()` keys from `src/shared/i18n/ru.ts`; colors only from `useTheme()` tokens; a lint rule forbids color literals and raw strings in `src/app/` and `ui/` |

No violations: Complexity Tracking stays empty.

**Post-design re-check (after Phase 1)**: PASS. The data model keeps money in integer minor
units and derives balances from operations, which serves SC-002 without extra complexity.
Soft-deleting wallets (hidden everywhere, kept for history) matches the spec's "past expenses
stay" rule and adds no user-visible state.

## Project Structure

### Documentation (this feature)

```text
specs/001-expense-tracker-mvp/
├── plan.md              # This file
├── research.md          # Phase 0: decisions and alternatives
├── data-model.md        # Phase 1: entities, fields, validation, derived values
├── quickstart.md        # Phase 1: how to run and verify on a phone
├── contracts/
│   ├── storage.md             # SQLite tables, migrations, AsyncStorage keys
│   └── exchange-rates-api.md  # Rates endpoint, cache and fallback
└── tasks.md             # Phase 2 (/speckit-tasks), not created here
```

### Source Code (repository root)

```text
src/app/                            # Expo Router (SDK 58 default location): thin route files only
├── _layout.tsx                     # Providers: theme, i18n, store hydration gate
├── (tabs)/
│   ├── _layout.tsx                 # Tabs: Home, Wallets, Recurring, Debts
│   ├── index.tsx                   # Home: month total, category bar, expenses by day
│   ├── wallets.tsx
│   ├── recurring.tsx
│   └── debts.tsx
├── expense/new.tsx  expense/[id].tsx          # modal
├── wallet/new.tsx   wallet/[id].tsx           # modal; [id] has top-up and balance fix
├── recurring/new.tsx recurring/[id].tsx       # modal
├── debt/new.tsx     debt/[id].tsx             # modal
└── settings/
    ├── index.tsx
    ├── currencies.tsx              # "Мои валюты"
    ├── base-currency.tsx
    └── categories.tsx

src/
├── entities/          # model.ts = zod form schema + TS types; repo.ts = Drizzle writes;
│                      # queries.ts = Drizzle reads used with useLiveQuery; lib = pure math
│   ├── wallet/        { model.ts, repo.ts, queries.ts, balance.ts, ui/ (WalletCard, WalletForm, WalletChips) }
│   ├── operation/     { model.ts, repo.ts, queries.ts, aggregate.ts, ui/ (ExpenseRow, ExpenseForm) }
│   ├── category/      { model.ts, repo.ts, queries.ts, starter.ts, ui/ (CategoryGrid, CategoryBar, CategoryForm) }
│   ├── recurring/     { model.ts, repo.ts, queries.ts, schedule.ts, ui/ (RecurringCard, RecurringForm) }
│   ├── debt/          { model.ts, repo.ts, queries.ts, sort.ts, ui/ (DebtCard, DebtForm) }
│   ├── settings/      { model.ts, store.ts }            # Zustand + AsyncStorage
│   └── rates/         { model.ts, store.ts, fetchRates.ts, currencies.ts }  # Zustand + AsyncStorage
└── shared/
    ├── db/            client.ts (openDatabaseSync + drizzle), schema.ts, migrations/ (drizzle-kit output)
    ├── lib/           money.ts, period.ts, dates.ts, convert.ts, id.ts, persist.ts
    ├── ui/            Screen, Card, TotalCard, Chip, ColorPicker, Segmented, FormRow,
    │                  AmountInput, Button, LetterCircle, EmptyState
    ├── theme/         tokens.ts (light), ThemeProvider.tsx, useTheme.ts
    ├── i18n/          index.ts, ru.ts (typed keys)
    └── notifications/ scheduler.ts, permissions.ts

tests/ (colocated as *.test.ts next to the code they cover)
```

**Structure Decision**: a single Expo project following the constitution's
`src/app/` + `src/entities` + `src/shared` layout. Forms live in each entity's `ui/` folder, so
route files stay a few lines long. Expenses, top-ups and balance corrections share one
`operations` table because all three change a wallet's balance. Pure aggregation functions
(`balance.ts`, `aggregate.ts`, `sort.ts`) take plain rows, so they are unit-tested without a
database; `queries.ts` stays thin.

Root config: `drizzle.config.ts` (dialect `sqlite`, driver `expo`), `babel.config.js` with
`inline-import` for `.sql`, and `metro.config.js` adding `sql` to `sourceExts`.

## Complexity Tracking

No constitution violations to justify.
