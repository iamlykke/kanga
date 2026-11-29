-- Transfers between wallets: two new operation kinds and the column that links the halves.
-- SQLite cannot alter CHECK constraints, so the table is rebuilt; existing rows get no transfer id.
-- Hand-fixed after drizzle-kit: it copied a column the old table lacks and qualified the CHECKs
-- with the temporary table name, which breaks once the table is renamed.
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_operations` (
	`id` text PRIMARY KEY NOT NULL,
	`wallet_id` text NOT NULL,
	`kind` text NOT NULL,
	`amount_minor` integer NOT NULL,
	`category_id` text,
	`note` text,
	`transfer_id` text,
	`date` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`wallet_id`) REFERENCES `wallets`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "operations_kind_check" CHECK("kind" in ('expense', 'topup', 'adjustment', 'transfer_out', 'transfer_in')),
	CONSTRAINT "operations_transfer_id_check" CHECK(("kind" in ('transfer_out', 'transfer_in')) = ("transfer_id" is not null)),
	CONSTRAINT "operations_expense_category_check" CHECK("kind" <> 'expense' or "category_id" is not null),
	CONSTRAINT "operations_amount_check" CHECK(("kind" = 'adjustment' and "amount_minor" <> 0) or "amount_minor" > 0)
);
--> statement-breakpoint
INSERT INTO `__new_operations`("id", "wallet_id", "kind", "amount_minor", "category_id", "note", "transfer_id", "date", "created_at", "updated_at") SELECT "id", "wallet_id", "kind", "amount_minor", "category_id", "note", NULL, "date", "created_at", "updated_at" FROM `operations`;--> statement-breakpoint
DROP TABLE `operations`;--> statement-breakpoint
ALTER TABLE `__new_operations` RENAME TO `operations`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `operations_wallet_idx` ON `operations` (`wallet_id`);--> statement-breakpoint
CREATE INDEX `operations_date_idx` ON `operations` (`date`);--> statement-breakpoint
CREATE INDEX `operations_transfer_idx` ON `operations` (`transfer_id`);