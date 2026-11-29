ALTER TABLE `operations` ADD `paid_amount_minor` integer;--> statement-breakpoint
ALTER TABLE `operations` ADD `paid_currency` text;--> statement-breakpoint
ALTER TABLE `wallets` ADD `fx_fee_bp` integer DEFAULT 0 NOT NULL;