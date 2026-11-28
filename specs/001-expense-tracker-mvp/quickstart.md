# Quickstart: run and verify the MVP

## Prerequisites

- Node 20+ on the Mac (Node 24 is installed)
- An Android phone with **Expo Go** from Google Play (SDK 58), on the same Wi-Fi as the Mac
- No Android Studio is needed until the EAS build

## Run

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go. Run the unit tests with `npm test`.

## Verification scenarios

Each scenario maps to a user story in [spec.md](./spec.md).

1. **Wallets (US1)**: create «Личный» (RSD, 50 000, violet) and «Бизнес» (EUR, 1 000, blue).
   The Wallets tab shows two cards and «Всего денег ≈ …». Top up «Личный» by 10 000, and the
   card shows 60 000 RSD. Set the balance to 58 500, and the card shows 58 500 RSD.
2. **Expense (US2)**: tap «+» on Home, enter 150. «Личный» is preselected; pick «Еда»; save.
   «Личный» shows 58 350. Edit the amount to 200 and the balance becomes 58 300. Delete the
   expense and it returns to 58 500.
3. **Month total (US3)**: add expenses in RSD and EUR. Home shows «Потрачено в <месяц> ≈ …»,
   the category bar sums to 100%, and the list is grouped by day. Add an expense dated last
   month: the total does not change.
4. **Categories (US4)**: create «Кофе» and mark it a favorite; it appears in the form grid.
   Delete it, confirm, and its expenses move to «Другое».
5. **Debts (US5)**: create «Я должен: Саша, 1 200 RSD, за пиво» and «Мне должны: Аня, 15 €,
   до вчера». Аня's card is first, marked «Просрочен». Tap «Вернул» on Саша and the card
   disappears; wallet balances do not change.
6. **Recurring (US6)**: create «Spotify, 599 RSD, месяц, завтра, за 1 день». The notification
   arrives today at 10:00 (or set the phone date forward). Set the date past it, reopen the
   app, and the next date moves one month ahead.
7. **Settings (US7)**: add EUR to «Мои валюты» and the wallet, recurring and debt forms show
   RSD and EUR chips. Change the base currency to EUR, and the totals switch to EUR while row
   amounts keep their own currency.
8. **Offline**: airplane mode on a fresh install. Totals show base-currency amounts only, with
   «без учёта других валют». Everything else works.
9. **Persistence (SC-005)**: force-close and reopen, then restart the phone; all data is still
   there.
