---
description: "Task list for the expense tracker MVP"
---

# Tasks: Expense tracker with wallets (MVP)

**Input**: Design documents from `specs/001-expense-tracker-mvp/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: unit tests for pure domain functions are included (constitution Principle V and
research.md §10). There are no end-to-end tests in the MVP.

**Organization**: tasks are grouped by user story. Every UI task (a screen or component) ends
with an `unslop` skill pass (constitution, Development Workflow); small deviations from the
mockups are fine. Each checkpoint lists the commit to make and how to check it on the phone in
Expo Go.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on unfinished tasks)
- **[Story]**: user story from spec.md (US1–US7)
- Paths follow the structure in plan.md

---

## Phase 1: Setup

**Purpose**: an Expo project that opens in Expo Go on the phone

- [x] T001 Initialize git in the repo root and add a `.gitignore` for Expo (node_modules, .expo, dist, android, ios, *.log, .env), keeping `.claude/` and `.specify/` tracked except `.claude/settings.local.json`, in `.gitignore`
- [x] T002 Scaffold the Expo SDK 58 app into the existing folder with `npx create-expo-app@latest` (default template, which uses Expo Router) in a temp dir, then move its files into the repo root without overwriting CONCEPT.md, specs/, .specify/ or .claude/; set `name`, `slug` and the Android `package` in `app.json`
- [x] T003 Remove the template's demo screens and components (`src/app/(tabs)/explore.tsx`, `components/`, `constants/`, `hooks/`, sample assets) and the `reset-project` script, in `src/app/` and `package.json`
- [x] T004 Enable TypeScript strict options (`strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`) and the `@/*` → `src/*` path alias in `tsconfig.json`
- [x] T005 [P] Configure ESLint (`eslint-config-expo`) and Prettier, adding a `no-restricted-syntax` rule that forbids hex/rgb color literals and raw JSX text in `src/app/**` and `src/**/ui/**`, in `eslint.config.js` and `.prettierrc`
- [x] T006 [P] Install dependencies with `npx expo install expo-sqlite drizzle-orm zustand @react-native-async-storage/async-storage react-hook-form zod @hookform/resolvers date-fns i18next react-i18next expo-localization expo-notifications expo-crypto @react-native-community/datetimepicker react-native-reanimated react-native-worklets` and dev deps `drizzle-kit babel-plugin-inline-import`; add `drizzle.config.ts` (dialect `sqlite`, driver `expo`, schema `src/shared/db/schema.ts`, out `src/shared/db/migrations`), `inline-import` for `.sql` in `babel.config.js`, `sql` in Metro `sourceExts` in `metro.config.js`, and a `db:generate` script, in `package.json`, `drizzle.config.ts`, `babel.config.js` and `metro.config.js`
- [x] T007 [P] Set up Jest with the `jest-expo` preset and `@testing-library/react-native`, and add `test`, `lint` and `typecheck` scripts, in `package.json` and `jest.config.js`

**Checkpoint**: `npx expo start` shows an empty app in Expo Go; `npm run typecheck`, `npm run lint` and `npm test` pass.
Commit: `chore: scaffold Expo SDK 58 app with strict TS, lint and jest`.

---

## Phase 2: Foundational

**Purpose**: shared lib, theme, i18n, stores and navigation that every story needs

**⚠️ No user story work begins until this phase is done**

### Domain lib (pure functions, tested)

- [x] T008 [P] Implement money helpers `toMinor`, `fromMinor`, `formatMoney` (Intl, RSD shown with 0 fraction digits, non-breaking thousands separator) and `parseAmountInput` in `src/shared/lib/money.ts` with tests in `src/shared/lib/money.test.ts`
- [x] T009 [P] Implement date helpers `today()`, `isSameMonth`, `dayLabel` («Сегодня», «Вчера», `d MMMM` in ru) and `monthName` in `src/shared/lib/dates.ts` with tests in `src/shared/lib/dates.test.ts`
- [x] T010 [P] Implement `addPeriod(date, period, anchorDay)` with the month-end rule and `rollForward(nextDate, period, anchorDay, today)` per data-model.md `RecurringPayment.anchorDay` and `RecurringPayment.nextDate`, in `src/shared/lib/period.ts` with tests (31 Jan → 28/29 Feb → 31 Mar; 3 missed months; weekly; yearly 29 Feb) in `src/shared/lib/period.test.ts`
- [x] T011 [P] Implement `convert(money, to, rates)` returning `null` on a missing rate, and `sumInBase(moneys, base, rates)` returning `{ totalMinor, approx, partial }` per data-model.md "Rates cache", in `src/shared/lib/convert.ts` with tests in `src/shared/lib/convert.test.ts`
- [x] T012 [P] Implement `newId()` on `expo-crypto` `randomUUID` in `src/shared/lib/id.ts`
- [x] T013 [P] Add the currency list and the `CurrencyCode` branded type in `src/shared/lib/currency.ts` (in shared, so lib code does not depend on entities)

### Theme and i18n

- [x] T014 [P] Create light theme tokens (surfaces, text primary/secondary/muted, border, accent, danger, and 8 `UserColor` entries with `solid` and `tint`) per data-model.md `UserColor`, plus `ThemeProvider` and `useTheme()`, in `src/shared/theme/tokens.ts`, `src/shared/theme/ThemeProvider.tsx` and `src/shared/theme/useTheme.ts`
- [x] T015 [P] Set up i18next with a typed `ru` resource (module augmentation, so unknown keys fail typecheck) and Russian plural rules; `expo-localization` is wired but resolves to `ru`, in `src/shared/i18n/index.ts` and `src/shared/i18n/ru.ts`

### Shared UI primitives

- [x] T016 Build `Screen`, `Card`, `Button` (primary/secondary, 44 pt minimum hit area), `Chip`, `Segmented`, `FormRow`, `TextField`, `AmountInput`, `ColorPicker` (8 `UserColor` circles), `LetterCircle` and `EmptyState`, using only theme tokens and `t()` keys, then run an unslop pass, in `src/shared/ui/`
- [x] T017 Build `TotalCard` (one label + one number, optional «≈» prefix and the «без учёта других валют» caption) and `AddRow` (dashed «+ Новый …» card), then run an unslop pass, in `src/shared/ui/TotalCard.tsx` and `src/shared/ui/AddRow.tsx`

### Database, stores and persistence

- [x] T018 Create the SQLite client (`openDatabaseSync` with `enableChangeListener`, `PRAGMA foreign_keys = ON`, Drizzle instance) and the full Drizzle schema for `wallets`, `operations` (with the `kind` CHECK), `categories`, `recurring_payments` and `debts` per data-model.md and contracts/storage.md, then run `npm run db:generate` to create the first migration; also create a `createPersistedStore` helper (Zustand `persist` + AsyncStorage, `version`, zod-validated `migrate`, `hasHydrated` flag) for the settings and rates stores, in `src/shared/db/client.ts`, `src/shared/db/schema.ts`, `src/shared/db/migrations/` and `src/shared/lib/persist.ts`
- [x] T019 [P] Define Settings with zod and its store per data-model.md `Settings.baseCurrency`, `Settings.myCurrencies`, `Settings.defaultRemindDaysBefore` and `Settings.lastUsedWalletId`, key `et.settings.v1`, in `src/entities/settings/model.ts` and `src/entities/settings/store.ts`
- [x] T020 [P] Define the Category zod schema, the starter set from spec US4 (Еда, Транспорт, Кафе, Покупки, Подписки, Связь, Интернет, Аренда, Коммуналка, Здоровье, Другое, with icons and colors; the first 7 favorites), `seedCategoriesIfEmpty()` and the `categoriesQuery` for `useLiveQuery`, per data-model.md `Category.name`, `Category.isFavorite` and `Category.isFallback`, in `src/entities/category/model.ts`, `src/entities/category/starter.ts`, `src/entities/category/repo.ts` and `src/entities/category/queries.ts`
- [x] T021 [P] Define the rates cache schema, store (key `et.rates.v1`) and `fetchRates()` (8 s timeout, zod-validated response, at most once per 24 h) per contracts/exchange-rates-api.md, in `src/entities/rates/model.ts`, `src/entities/rates/store.ts` and `src/entities/rates/fetchRates.ts`

### App shell

- [x] T022 Build the root layout: ThemeProvider, i18n init, a startup gate that keeps the splash screen until Drizzle `useMigrations` succeeds, the category seed runs and the settings/rates stores have hydrated (a blocking error screen if a migration fails), and a rates refresh on start and on foreground (AppState), in `src/app/_layout.tsx`
- [x] T023 Build the tab layout with 4 tabs (Главная, Кошельки, Регулярные, Долги), icons, the settings gear in each tab header and placeholder screens, then run an unslop pass, in `src/app/(tabs)/_layout.tsx`, `src/app/(tabs)/index.tsx`, `src/app/(tabs)/wallets.tsx`, `src/app/(tabs)/recurring.tsx` and `src/app/(tabs)/debts.tsx`
- [x] T024 Register modal routes (`expense/new`, `wallet/new`, `recurring/new`, `debt/new` and their `[id]` versions) and a `settings` stack with placeholder screens, in `src/app/_layout.tsx` and the route files listed in plan.md

**Checkpoint**: four tabs switch, the gear opens Settings, modals open and close; data survives an app restart (check with a temporary debug value); tests pass.
Commit: `feat: add foundation (lib, theme, i18n, stores, navigation)`.

---

## Phase 3: User Story 1 — Wallets and balance (Priority: P1) 🎯 MVP

**Goal**: create wallets, top them up, fix balances, see total money

**Independent Test**: quickstart.md scenario 1

- [x] T025 [P] [US1] Define Wallet with zod per data-model.md `Wallet.name`, `Wallet.currency`, `Wallet.initialMinor`, `Wallet.color`, `Wallet.quickPick` and `Wallet.deletedAt`, in `src/entities/wallet/model.ts`
- [x] T026 [P] [US1] Define Operation as a zod discriminated union (`expense`, `topup`, `adjustment`) per data-model.md `Operation.kind`, `Operation.amountMinor` and `Operation.note`, in `src/entities/operation/model.ts`
- [x] T027 [US1] Create the wallet repo (Drizzle writes) with `createWallet`, `updateWallet` (currency is locked once the wallet has operations, per data-model.md `Wallet.currency`), `setQuickPick` and `softDeleteWallet`, plus `walletsQuery` (non-deleted) for `useLiveQuery`, in `src/entities/wallet/repo.ts` and `src/entities/wallet/queries.ts`
- [x] T028 [US1] Create the operation repo with `addTopup` and `setBalance` (inserts an `adjustment` with the signed delta inside a transaction), in `src/entities/operation/repo.ts`
- [x] T029 [US1] Implement the pure `walletBalance(initialMinor, operations)` and `totalMoney(wallets, balances, base, rates)` in `src/entities/wallet/balance.ts` with tests in `src/entities/wallet/balance.test.ts`, and a `walletBalancesQuery` (SUM grouped by `wallet_id` and `kind`) in `src/entities/wallet/queries.ts`
- [x] T030 [US1] Build `WalletCard` (white card, colored icon tile only, name, «Быстрый выбор» or «Скрыт из быстрого выбора», balance in the wallet's currency), then run an unslop pass, in `src/entities/wallet/ui/WalletCard.tsx`
- [x] T031 [US1] Build `WalletForm` (react-hook-form + zod: name, starting amount, currency chips from `Settings.myCurrencies` plus «Другая» with search, ColorPicker, quick-pick switch), then run an unslop pass, in `src/entities/wallet/ui/WalletForm.tsx`
- [x] T032 [US1] Build the currency picker sheet (search, full list) used by «Другая», then run an unslop pass, in `src/shared/ui/CurrencyPicker.tsx`
- [x] T033 [US1] Wire the Wallets tab: TotalCard «Всего денег», a list of WalletCards with 8 px gaps, AddRow «Новый кошелёк» and an EmptyState, then run an unslop pass, in `src/app/(tabs)/wallets.tsx`
- [x] T034 [US1] Wire wallet create and detail routes: the detail screen shows the balance with «Пополнить», «Изменить баланс», edit fields and «Удалить» with a confirmation, then run an unslop pass, in `src/app/wallet/new.tsx` and `src/app/wallet/[id].tsx`
- [x] T035 [US1] On the first wallet, set `Settings.baseCurrency` to its currency if the user hasn't picked one, in `src/entities/settings/store.ts`

**Checkpoint**: quickstart scenario 1 passes on the phone.
Commit: `feat(wallets): wallets with top-up, balance fix and total money`.

---

## Phase 4: User Story 2 — Add an expense quickly (Priority: P1)

**Goal**: record an expense in ≤ 3 taps after the amount; the wallet balance drops

**Independent Test**: quickstart.md scenario 2

- [ ] T036 [US2] Add `addExpense`, `updateExpense` (wallet changes are allowed only to a same-currency, non-deleted wallet) and `deleteExpense` to the operation repo, and update `Settings.lastUsedWalletId` on save, in `src/entities/operation/repo.ts`
- [ ] T037 [P] [US2] Build `CategoryGrid` (favorites as 4-column tiles plus «Ещё» opening the full list), then run an unslop pass, in `src/entities/category/ui/CategoryGrid.tsx`
- [ ] T038 [P] [US2] Build `WalletChips` (quick-pick wallets, colored dot, currency; «Другой» opens the hidden ones), then run an unslop pass, in `src/entities/wallet/ui/WalletChips.tsx`
- [ ] T039 [US2] Build `ExpenseForm` (autofocused AmountInput with the currency taken from the selected wallet, WalletChips defaulting to `Settings.lastUsedWalletId` or the only wallet, CategoryGrid, date row with a date picker, note field per data-model.md `Operation.note`, «Сохранить»; amount > 0 validation shown next to the field), then run an unslop pass, in `src/entities/operation/ui/ExpenseForm.tsx`
- [ ] T040 [US2] Wire «Добавить трату» and the edit route with a delete action, plus a «+» button on Home that opens it, then run an unslop pass, in `src/app/expense/new.tsx`, `src/app/expense/[id].tsx` and `src/app/(tabs)/index.tsx`
- [ ] T041 [US2] Add a component test: the default wallet is preselected, an amount of 0 shows the error, and saving reduces the balance, in `src/entities/operation/ui/ExpenseForm.test.tsx`

**Checkpoint**: quickstart scenario 2 passes on the phone.
Commit: `feat(expenses): add, edit and delete expenses`.

---

## Phase 5: User Story 3 — Spent this month (Priority: P1)

**Goal**: Home shows the month total, category shares and expenses by day

**Independent Test**: quickstart.md scenario 3

- [ ] T042 [US3] Add `monthExpensesQuery(month)` (expenses joined with wallet currency and category, `date` in the month, newest first) in `src/entities/operation/queries.ts`, and the pure `monthSpent(rows, base, rates)`, `categoryShares(rows, base, rates)` (top 5 plus «Другое», largest-remainder rounding to 100%) and `groupByDay(rows, today)` in `src/entities/operation/aggregate.ts` with tests in `src/entities/operation/aggregate.test.ts`
- [ ] T043 [P] [US3] Build `CategoryBar` (segmented bar of shares plus a legend with percentages), then run an unslop pass, in `src/entities/category/ui/CategoryBar.tsx`
- [ ] T044 [P] [US3] Build `ExpenseRow` (category icon tile, note or category name, category subtitle, one amount in its currency; memoized for FlatList), then run an unslop pass, in `src/entities/operation/ui/ExpenseRow.tsx`
- [ ] T045 [US3] Wire Home: TotalCard «Потрачено в <месяц>», CategoryBar, a SectionList grouped by day, the «+» button and an EmptyState inviting the first expense, then run an unslop pass, in `src/app/(tabs)/index.tsx`

**Checkpoint**: quickstart scenario 3 passes; scrolling 200+ test expenses stays smooth.
Commit: `feat(home): month total, category shares and expenses by day`.

---

## Phase 6: User Story 4 — Categories (Priority: P2)

**Goal**: create, rename, delete categories and pick favorites

**Independent Test**: quickstart.md scenario 4

- [ ] T046 [US4] Add `createCategory`, `renameCategory`, `toggleFavorite` (max 7, per data-model.md `Category.isFavorite`) and `removeCategory` (in one transaction, reassigns its expenses to the fallback category; blocked for `Category.isFallback`) to the category repo, in `src/entities/category/repo.ts`
- [ ] T047 [US4] Build the categories settings screen: a list with favorite toggles, create and rename sheets (name per data-model.md `Category.name`, an icon from a fixed set, ColorPicker), and delete with a confirmation, then run an unslop pass, in `src/app/settings/categories.tsx` and `src/entities/category/ui/CategoryForm.tsx`
- [ ] T048 [US4] Let «Ещё» in CategoryGrid open the full list with «Создать категорию», then run an unslop pass, in `src/entities/category/ui/CategoryGrid.tsx`

**Checkpoint**: quickstart scenario 4 passes.
Commit: `feat(categories): custom categories and favorites`.

---

## Phase 7: User Story 5 — Debts both ways (Priority: P2)

**Goal**: track who owes whom; «Вернул»/«Вернули» removes a debt

**Independent Test**: quickstart.md scenario 5

- [ ] T049 [P] [US5] Define the Debt zod schema, the repo (`createDebt`, `updateDebt`, `settleDebt` which deletes the row) and `debtsQuery`, per data-model.md `Debt.direction`, `Debt.person`, `Debt.amountMinor`, `Debt.dueDate` and `Debt.note`, in `src/entities/debt/model.ts`, `src/entities/debt/repo.ts` and `src/entities/debt/queries.ts`
- [ ] T050 [US5] Implement the pure `splitAndSortDebts(rows, today)` (by direction; overdue first, then by due date, then undated) and `isOverdue`, in `src/entities/debt/sort.ts` with tests in `src/entities/debt/sort.test.ts`
- [ ] T051 [P] [US5] Build `DebtCard` (no avatar; name and amount on the top row, the note wrapping in full, the due line or «Просрочен с …» with an icon, a full-width «Вернул»/«Вернули» button), then run an unslop pass, in `src/entities/debt/ui/DebtCard.tsx`
- [ ] T052 [P] [US5] Build `DebtForm` (Segmented «Я должен / Мне должны» switching the label «Кому» / «Кто должен», name, amount with currency chips from `Settings.myCurrencies`, note «За что», optional «Вернуть до»), then run an unslop pass, in `src/entities/debt/ui/DebtForm.tsx`
- [ ] T053 [US5] Wire the Debts tab (two sections, AddRow «Новый долг», EmptyState) and the create/edit routes, then run an unslop pass, in `src/app/(tabs)/debts.tsx`, `src/app/debt/new.tsx` and `src/app/debt/[id].tsx`

**Checkpoint**: quickstart scenario 5 passes.
Commit: `feat(debts): debts in both directions`.

---

## Phase 8: User Story 6 — Recurring payments and reminders (Priority: P3)

**Goal**: recurring payments remind N days before and move to the next period on their own

**Independent Test**: quickstart.md scenario 6

- [ ] T054 [P] [US6] Define the RecurringPayment zod schema, the repo (`createRecurring`, `updateRecurring`, `removeRecurring`) and `recurringQuery` (ordered by `next_date`), per data-model.md `RecurringPayment.name`, `RecurringPayment.color`, `RecurringPayment.amountMinor`, `RecurringPayment.period`, `RecurringPayment.anchorDay`, `RecurringPayment.nextDate` and `RecurringPayment.remindDaysBefore`, in `src/entities/recurring/model.ts`, `src/entities/recurring/repo.ts` and `src/entities/recurring/queries.ts`
- [ ] T055 [US6] Implement the notification scheduler: request permission, schedule reminders for the next 3 occurrences at 10:00 local time, cancel by the stored ids per data-model.md `RecurringPayment.notificationIds`, and set an Android notification channel, in `src/shared/notifications/scheduler.ts` and `src/shared/notifications/permissions.ts`
- [ ] T056 [US6] On app start and foreground, roll overdue `nextDate`s forward with `rollForward` and reschedule; reschedule on every create, update and remove, in `src/entities/recurring/schedule.ts` and `src/app/_layout.tsx`
- [ ] T057 [P] [US6] Build `RecurringCard` (LetterCircle in the payment color, name, next date with «Завтра» accented, period, one amount), then run an unslop pass, in `src/entities/recurring/ui/RecurringCard.tsx`
- [ ] T058 [P] [US6] Build `RecurringForm` (name with a live LetterCircle, ColorPicker, amount with currency chips from `Settings.myCurrencies`, Segmented period, next-date picker, reminder picker 0/1/3/7 days), then run an unslop pass, in `src/entities/recurring/ui/RecurringForm.tsx`
- [ ] T059 [US6] Wire the Recurring tab (sorted by next date, AddRow «Новый платёж», a banner when notifications are denied linking to system settings) and the create/edit routes, then run an unslop pass, in `src/app/(tabs)/recurring.tsx`, `src/app/recurring/new.tsx` and `src/app/recurring/[id].tsx`

**Checkpoint**: quickstart scenario 6 passes (a reminder arrives; the date rolls forward after reopening).
Commit: `feat(recurring): recurring payments with local reminders`.

---

## Phase 9: User Story 7 — Settings (Priority: P3)

**Goal**: base currency, «Мои валюты», default reminder, about

**Independent Test**: quickstart.md scenario 7

- [ ] T060 [US7] Build the Settings screen with groups Валюты (base currency, «Мои валюты»), Траты (Категории), Напоминания (default days, notification status) and О приложении (privacy policy link, rates attribution, version), then run an unslop pass, in `src/app/settings/index.tsx`
- [ ] T061 [P] [US7] Build «Мои валюты» (checked currencies on top, the base currency locked, search, then the rest) per data-model.md `Settings.myCurrencies`, then run an unslop pass, in `src/app/settings/currencies.tsx`
- [ ] T062 [P] [US7] Build the base currency picker per data-model.md `Settings.baseCurrency` (choosing one also adds it to «Мои валюты»), then run an unslop pass, in `src/app/settings/base-currency.tsx`

**Checkpoint**: quickstart scenario 7 passes; totals switch currency while row amounts stay unchanged.
Commit: `feat(settings): base currency, my currencies and reminders`.

---

## Phase 10: Polish and release prep

- [ ] T063 Run quickstart scenarios 8 (offline) and 9 (persistence) and fix what fails, in the affected files
- [ ] T064 [P] Accessibility pass: labels on icon buttons, 44 pt targets, contrast against the tokens, overdue state not marked by color alone, across `src/shared/ui/` and `src/entities/*/ui/`
- [ ] T065 [P] Run a final unslop pass across all four tabs and all four forms together for consistency, in `src/app/` and `src/entities/*/ui/`
- [ ] T066 [P] Add the app icon, splash screen and adaptive icon, in `assets/` and `app.json`
- [ ] T067 Write the privacy policy page text (data stays on the device; the only network call is for exchange rates; Android Auto Backup may copy app data into the user's own Google account) in `docs/privacy-policy.md`
- [ ] T068 Configure EAS Build for an Android AAB (`eas.json` with a production profile and `versionCode` auto-increment) and confirm `android.allowBackup: true` (FR-029a), in `eas.json` and `app.json`
- [ ] T069 Write a README (what the app does, stack, structure, how to run, screenshots) in `README.md`

**Checkpoint**: every quickstart scenario passes; `npm run typecheck && npm run lint && npm test` is green; an AAB builds on EAS.
Commit: `chore: polish, a11y, icons and EAS build config`.

---

## Dependencies and execution order

- **Setup (Phase 1)** → **Foundational (Phase 2)** → user stories.
- **US1 (wallets)** comes first: US2 deducts from wallets.
- **US2 (expenses)** depends on US1 and on the starter categories from T020.
- **US3 (home)** depends on US2, since it shows expenses.
- **US4 (categories)** depends on US2's CategoryGrid.
- **US5 (debts)** and **US6 (recurring)** depend only on Foundational and can start any time
  after Phase 2, in parallel with US1–US4.
- **US7 (settings)** depends only on Foundational; US1, US5 and US6 read its store, which
  T019 already provides.
- **Polish** comes last.

## Parallel opportunities

- Phase 2: T008–T015 are independent files; T019–T021 are independent files.
- US1: T025 and T026 together.
- US2: T037 and T038 together, then T039.
- US3: T043 and T044 together after T042.
- US5: T049, T051 and T052 together, then T050 and T053.
- US6: T054, T057 and T058 together; T055 alongside them.
- US5, US6 and US7 can run as separate tracks once Phase 2 is done.

## Implementation strategy

1. **MVP slice**: Phases 1–5 (Setup, Foundation, US1–US3). These give wallets, expenses and the
   home total, a usable expense tracker on the phone.
2. **Increment 2**: US4 (categories) and US5 (debts).
3. **Increment 3**: US6 (recurring) and US7 (settings).
4. **Release**: Phase 10, then the Google Play listing (outside these tasks).

Stop at each checkpoint, check on the phone, commit, then continue.
