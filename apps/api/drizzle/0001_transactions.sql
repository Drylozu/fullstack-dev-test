CREATE TABLE "customers" (
	"id" uuid PRIMARY KEY NOT NULL,
	"full_name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "customers_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "deliveries" (
	"id" uuid PRIMARY KEY NOT NULL,
	"transaction_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"customer_id" uuid NOT NULL,
	"recipient_full_name" text NOT NULL,
	"recipient_phone" text NOT NULL,
	"recipient_address" text NOT NULL,
	"recipient_city" text NOT NULL,
	"recipient_department" text NOT NULL,
	"status" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "deliveries_transaction_id_unique" UNIQUE("transaction_id"),
	CONSTRAINT "deliveries_status_valid" CHECK ("deliveries"."status" IN ('PENDING_DISPATCH'))
);
--> statement-breakpoint
CREATE TABLE "transactions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"reference" text NOT NULL,
	"product_id" uuid NOT NULL,
	"product_name" text NOT NULL,
	"quantity" integer NOT NULL,
	"product_amount_in_cents" integer NOT NULL,
	"base_fee_in_cents" integer NOT NULL,
	"delivery_fee_in_cents" integer NOT NULL,
	"total_in_cents" integer NOT NULL,
	"currency" char(3) NOT NULL,
	"installments" integer NOT NULL,
	"card_brand" text NOT NULL,
	"card_last_four" char(4) NOT NULL,
	"customer_id" uuid NOT NULL,
	"delivery_full_name" text NOT NULL,
	"delivery_phone" text NOT NULL,
	"delivery_address" text NOT NULL,
	"delivery_city" text NOT NULL,
	"delivery_department" text NOT NULL,
	"status" text NOT NULL,
	"gateway_transaction_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "transactions_reference_unique" UNIQUE("reference"),
	CONSTRAINT "transactions_quantity_positive" CHECK ("transactions"."quantity" > 0),
	CONSTRAINT "transactions_product_amount_positive" CHECK ("transactions"."product_amount_in_cents" > 0),
	CONSTRAINT "transactions_base_fee_not_negative" CHECK ("transactions"."base_fee_in_cents" >= 0),
	CONSTRAINT "transactions_delivery_fee_not_negative" CHECK ("transactions"."delivery_fee_in_cents" >= 0),
	CONSTRAINT "transactions_total_is_sum" CHECK ("transactions"."total_in_cents" = "transactions"."product_amount_in_cents" + "transactions"."base_fee_in_cents" + "transactions"."delivery_fee_in_cents"),
	CONSTRAINT "transactions_total_positive" CHECK ("transactions"."total_in_cents" > 0),
	CONSTRAINT "transactions_currency_is_cop" CHECK ("transactions"."currency" = 'COP'),
	CONSTRAINT "transactions_installments_valid" CHECK ("transactions"."installments" IN (1, 2, 3, 6, 12, 24, 36)),
	CONSTRAINT "transactions_card_brand_valid" CHECK ("transactions"."card_brand" IN ('visa', 'mastercard')),
	CONSTRAINT "transactions_card_last_four_digits" CHECK ("transactions"."card_last_four" ~ '^[0-9]{4}$'),
	CONSTRAINT "transactions_status_valid" CHECK ("transactions"."status" IN ('PENDING', 'APPROVED', 'DECLINED', 'VOIDED', 'ERROR'))
);
--> statement-breakpoint
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_transaction_id_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."transactions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "transactions_status_idx" ON "transactions" USING btree ("status");