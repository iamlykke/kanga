CREATE TABLE `categories` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`icon` text NOT NULL,
	`color` text NOT NULL,
	`is_starter` integer DEFAULT false NOT NULL,
	`is_favorite` integer DEFAULT false NOT NULL,
	`is_fallback` integer DEFAULT false NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `debts` (
	`id` text PRIMARY KEY NOT NULL,
	`direction` text NOT NULL,
	`person` text NOT NULL,
	`amount_minor` integer NOT NULL,
	`currency` text NOT NULL,
	`due_date` text,
	`note` text,
	`created_at` text NOT NULL,
	CONSTRAINT "debts_direction_check" CHECK("debts"."direction" in ('i_owe', 'owed_to_me')),
	CONSTRAINT "debts_amount_check" CHECK("debts"."amount_minor" > 0)
);
--> statement-breakpoint
CREATE TABLE `operations` (
	`id` text PRIMARY KEY NOT NULL,
	`wallet_id` text NOT NULL,
	`kind` text NOT NULL,
	`amount_minor` integer NOT NULL,
	`category_id` text,
	`note` text,
	`date` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`wallet_id`) REFERENCES `wallets`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "operations_kind_check" CHECK("operations"."kind" in ('expense', 'topup', 'adjustment')),
	CONSTRAINT "operations_expense_category_check" CHECK("operations"."kind" <> 'expense' or "operations"."category_id" is not null),
	CONSTRAINT "operations_amount_check" CHECK(("operations"."kind" = 'adjustment' and "operations"."amount_minor" <> 0) or "operations"."amount_minor" > 0)
);
--> statement-breakpoint
CREATE INDEX `operations_wallet_idx` ON `operations` (`wallet_id`);--> statement-breakpoint
CREATE INDEX `operations_date_idx` ON `operations` (`date`);--> statement-breakpoint
CREATE TABLE `recurring_payments` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`color` text NOT NULL,
	`amount_minor` integer NOT NULL,
	`currency` text NOT NULL,
	`period` text NOT NULL,
	`anchor_day` integer NOT NULL,
	`next_date` text NOT NULL,
	`remind_days_before` integer DEFAULT 1 NOT NULL,
	`notification_ids` text DEFAULT '[]' NOT NULL,
	`created_at` text NOT NULL,
	CONSTRAINT "recurring_period_check" CHECK("recurring_payments"."period" in ('week', 'month', 'year')),
	CONSTRAINT "recurring_anchor_check" CHECK("recurring_payments"."anchor_day" between 1 and 31),
	CONSTRAINT "recurring_amount_check" CHECK("recurring_payments"."amount_minor" > 0)
);
--> statement-breakpoint
CREATE TABLE `wallets` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`currency` text NOT NULL,
	`initial_minor` integer DEFAULT 0 NOT NULL,
	`color` text NOT NULL,
	`quick_pick` integer DEFAULT true NOT NULL,
	`created_at` text NOT NULL,
	`deleted_at` text
);
