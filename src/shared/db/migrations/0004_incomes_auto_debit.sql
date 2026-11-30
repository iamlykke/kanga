-- Incomes: a top-up gets an optional source. Recurring payments: «списывается сам» with a wallet
-- and a category. SQLite cannot alter CHECK constraints, so both tables are rebuilt.
-- Hand-fixed after drizzle-kit: it copied the new columns from tables that lack them and
-- qualified the CHECKs with the temporary table names, which break after the rename.
-- The migrator runs in a transaction where foreign_keys=OFF has no effect, so an expense pointing
-- at a category that no longer exists is moved to «Другое» instead of failing the whole start.
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_operations` (
	`id` text PRIMARY KEY NOT NULL,
	`wallet_id` text NOT NULL,
	`kind` text NOT NULL,
	`amount_minor` integer NOT NULL,
	`category_id` text,
	`note` text,
	`paid_amount_minor` integer,
	`paid_currency` text,
	`income_source` text,
	`transfer_id` text,
	`date` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`wallet_id`) REFERENCES `wallets`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "operations_kind_check" CHECK("kind" in ('expense', 'topup', 'adjustment', 'transfer_out', 'transfer_in')),
	CONSTRAINT "operations_transfer_id_check" CHECK(("kind" in ('transfer_out', 'transfer_in')) = ("transfer_id" is not null)),
	CONSTRAINT "operations_expense_category_check" CHECK("kind" <> 'expense' or "category_id" is not null),
	CONSTRAINT "operations_income_source_check" CHECK("income_source" is null or ("kind" = 'topup' and "income_source" in ('salary', 'freelance', 'refund', 'gift', 'other'))),
	CONSTRAINT "operations_amount_check" CHECK(("kind" = 'adjustment' and "amount_minor" <> 0) or "amount_minor" > 0)
);
--> statement-breakpoint
INSERT INTO `__new_operations`("id", "wallet_id", "kind", "amount_minor", "category_id", "note", "paid_amount_minor", "paid_currency", "income_source", "transfer_id", "date", "created_at", "updated_at") SELECT "id", "wallet_id", "kind", "amount_minor", CASE WHEN "category_id" IS NULL OR "category_id" IN (SELECT "id" FROM `categories`) THEN "category_id" ELSE 'other' END, "note", "paid_amount_minor", "paid_currency", NULL, "transfer_id", "date", "created_at", "updated_at" FROM `operations`;--> statement-breakpoint
DROP TABLE `operations`;--> statement-breakpoint
ALTER TABLE `__new_operations` RENAME TO `operations`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `operations_wallet_idx` ON `operations` (`wallet_id`);--> statement-breakpoint
CREATE INDEX `operations_date_idx` ON `operations` (`date`);--> statement-breakpoint
CREATE INDEX `operations_transfer_idx` ON `operations` (`transfer_id`);--> statement-breakpoint
CREATE TABLE `__new_recurring_payments` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`color` text NOT NULL,
	`amount_minor` integer NOT NULL,
	`currency` text NOT NULL,
	`period` text NOT NULL,
	`anchor_day` integer NOT NULL,
	`next_date` text NOT NULL,
	`remind_days_before` integer DEFAULT 1 NOT NULL,
	`auto_debit` integer DEFAULT false NOT NULL,
	`wallet_id` text,
	`category_id` text,
	`notification_ids` text DEFAULT '[]' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`wallet_id`) REFERENCES `wallets`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "recurring_period_check" CHECK("period" in ('week', 'month', 'year')),
	CONSTRAINT "recurring_anchor_check" CHECK("anchor_day" between 1 and 31),
	CONSTRAINT "recurring_amount_check" CHECK("amount_minor" > 0),
	CONSTRAINT "recurring_auto_debit_check" CHECK("auto_debit" = 0 or ("wallet_id" is not null and "category_id" is not null))
);
--> statement-breakpoint
INSERT INTO `__new_recurring_payments`("id", "name", "color", "amount_minor", "currency", "period", "anchor_day", "next_date", "remind_days_before", "auto_debit", "wallet_id", "category_id", "notification_ids", "created_at") SELECT "id", "name", "color", "amount_minor", "currency", "period", "anchor_day", "next_date", "remind_days_before", 0, NULL, NULL, "notification_ids", "created_at" FROM `recurring_payments`;--> statement-breakpoint
DROP TABLE `recurring_payments`;--> statement-breakpoint
ALTER TABLE `__new_recurring_payments` RENAME TO `recurring_payments`;