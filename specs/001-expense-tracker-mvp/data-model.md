# Data Model: Expense tracker MVP

**Storage**: Wallet, Operation, Category, RecurringPayment and Debt are SQLite tables
(`wallets`, `operations`, `categories`, `recurring_payments`, `debts`) defined with Drizzle in
`src/shared/db/schema.ts`. Settings and the rates cache are AsyncStorage-backed Zustand stores.
Column names are snake_case in SQL and camelCase in TS. Booleans are `integer` 0/1 and arrays are
JSON `text`. Indexes: `operations(wallet_id)` and `operations(date)`.

All ids are UUID v4 strings. Dates without time are `YYYY-MM-DD` strings in local time;
timestamps are ISO strings. Money is `{ amountMinor: number (integer), currency: CurrencyCode }`.

## CurrencyCode

ISO 4217 code, `string` branded as `CurrencyCode`. Validated against the list in
`src/entities/rates/currencies.ts`.

## UserColor

`'violet' | 'teal' | 'blue' | 'coral' | 'pink' | 'amber' | 'green' | 'gray'`. Maps to theme
tokens (solid + tint). Shared by wallets and recurring payments.

## Wallet

| Field | Type | Rules |
|-------|------|-------|
| id | string | |
| name | string | 1–40 chars, trimmed, required |
| currency | CurrencyCode | required; immutable once the wallet has any operation |
| initialMinor | integer | may be negative |
| color | UserColor | default `violet` |
| quickPick | boolean | default `true` (FR-004a) |
| createdAt | timestamp | |
| deletedAt | timestamp \| null | soft delete; deleted wallets are hidden everywhere and excluded from «Всего денег» |

Derived: `balanceMinor = initialMinor + Σ topup + Σ adjustment − Σ expense` over non-deleted
operations of this wallet.

## Operation (discriminated union on `kind`)

Common fields: `id`, `walletId`, `amountMinor` (integer), `date` (YYYY-MM-DD), `createdAt`,
`updatedAt`. Currency is always the wallet's currency and is not stored. In SQLite this is
one `operations` table with a `kind` column and nullable `category_id` and `note`. A CHECK
constraint requires `category_id` when `kind = 'expense'`, and the TS type is a discriminated
union mapped from the row.

| kind | Extra fields | Rules |
|------|--------------|-------|
| `expense` | `categoryId`, `note?` (≤ 80 chars) | `amountMinor > 0` (FR-011) |
| `topup` | — | `amountMinor > 0` |
| `adjustment` | — | `amountMinor ≠ 0`, signed delta written by "set balance" |

Transitions:
- Edit an expense: amount, category, date and note can change. The wallet can change only to a
  non-deleted wallet with the same currency (spec edge case).
- Delete an expense removes the record, so the derived balance restores itself.
- Delete a wallet sets `deletedAt` on the wallet; its operations stay. Expenses still count in
  month totals and history. Rows show the wallet name in muted text if it is ever shown.

## Category

| Field | Type | Rules |
|-------|------|-------|
| id | string | starter ones have stable ids (`food`, `transport`, …) |
| name | string | 1–24 chars, unique case-insensitively |
| icon | IconName | from a fixed icon set |
| color | UserColor | |
| isStarter | boolean | |
| isFavorite | boolean | at most 7 favorites (FR-013a) |
| isFallback | boolean | true only for «Другое»; cannot be deleted (FR-014) |
| order | number | display order in the grid |

Delete: reassign its expenses to the fallback category, then remove it.

## RecurringPayment

| Field | Type | Rules |
|-------|------|-------|
| id | string | |
| name | string | 1–40 chars; the letter circle uses the first grapheme, uppercased |
| color | UserColor | |
| amountMinor | integer | > 0 |
| currency | CurrencyCode | any; not tied to a wallet |
| period | `'week' \| 'month' \| 'year'` | |
| anchorDay | 1–31 | day of month for month/year periods (month-end rule) |
| nextDate | YYYY-MM-DD | always today or later after roll-forward |
| remindDaysBefore | 0 \| 1 \| 3 \| 7 | default from settings |
| notificationIds | string[] | ids of the scheduled next-3 reminders |

Transition: `rollForward(payment, today)` advances `nextDate` by whole periods until
`nextDate >= today` (FR-023), then reminders are rescheduled.

## Debt

| Field | Type | Rules |
|-------|------|-------|
| id | string | |
| direction | `'i_owe' \| 'owed_to_me'` | |
| person | string | 1–40 chars |
| amountMinor | integer | > 0 |
| currency | CurrencyCode | |
| dueDate | YYYY-MM-DD \| null | |
| note | string \| null | ≤ 120 chars, wraps in the card |
| createdAt | timestamp | |

Derived: `isOverdue = dueDate !== null && dueDate < today`. Sort inside a direction: overdue,
then by due date ascending, then no due date by `createdAt`.
Transition: «Вернул»/«Вернули» deletes the record (no history, per Assumptions).

## Settings

| Field | Type | Default |
|-------|------|---------|
| baseCurrency | CurrencyCode | currency of the first wallet, or from locale (RSD/RUB/EUR…) |
| myCurrencies | CurrencyCode[] | `[baseCurrency]`; always contains `baseCurrency` (FR-025a) |
| defaultRemindDaysBefore | 0 \| 1 \| 3 \| 7 | 1 |
| lastUsedWalletId | string \| null | updated on every saved expense (FR-010) |

## Rates cache

| Field | Type |
|-------|------|
| base | CurrencyCode (the API base used, e.g. EUR) |
| rates | Record<CurrencyCode, number> (1 base = rate units) |
| fetchedAt | timestamp |

`convert(money, to, rates)`: via the base, `amount / rates[from] * rates[to]`, rounded to the
target's minor units. It returns `null` when a rate is missing; totals then skip that amount
and set `partial = true`.

## Derived views (selectors)

- `monthSpent(today)`: Σ expenses with `date` in the current calendar month, converted to the
  base currency → `{ total, approx: boolean, partial: boolean }` (FR-015).
- `categoryShares(today)`: up to 5 categories plus «Другое», percentages summing to 100.
- `expensesByDay(today)`: the current month's expenses grouped into «Сегодня», «Вчера» and
  `d MMMM`, newest first.
- `totalMoney()`: Σ balances of non-deleted wallets converted to the base currency
  → `{ total, approx, partial }`.
