ALTER TABLE "parcels"
  ADD COLUMN "home_delivery_requested" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE "branches" ADD COLUMN "booking_code_prefix" varchar(2);
--> statement-breakpoint
CREATE UNIQUE INDEX "branches_company_booking_code_prefix_uq"
  ON "branches" ("company_id", "booking_code_prefix");
--> statement-breakpoint
ALTER TABLE "locations" ADD COLUMN "use_pickup_queue" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
UPDATE "locations" AS location
SET "use_pickup_queue" = true
FROM "branches" AS branch
WHERE location."branch_id" = branch."id"
  AND location."company_id" = branch."company_id"
  AND location."is_deleted" = false
  AND location."can_receive" = true
  AND branch."is_deleted" = false
  AND branch."use_pickup_queue" = true;
--> statement-breakpoint
ALTER TABLE "pickup_queues"
  ADD COLUMN "hold_comment" varchar(500),
  ADD COLUMN "held_by" varchar(25) REFERENCES "users" ("id");
--> statement-breakpoint
ALTER TABLE "parcel_receiver_otps"
  ADD COLUMN "delivery_rider_id" varchar(25) REFERENCES "users" ("id");
--> statement-breakpoint
ALTER TABLE "parcels"
  ADD COLUMN "return_tag" varchar(28),
  ADD COLUMN "return_charge_psw" bigint NOT NULL DEFAULT 0 CHECK ("return_charge_psw" >= 0);
--> statement-breakpoint
UPDATE "parcels" SET "return_tag" = 'RT-' || upper("id") WHERE "status" = 20;
--> statement-breakpoint
CREATE UNIQUE INDEX "parcels_return_tag_uq" ON "parcels" ("return_tag");
--> statement-breakpoint
CREATE TABLE "receiver_cashier_delegates" (
  "id" varchar(25) PRIMARY KEY,
  "session_id" varchar(25) NOT NULL REFERENCES "cashier_sessions_enhanced" ("id"),
  "delegate_id" varchar(25) NOT NULL REFERENCES "users" ("id"),
  "mode" varchar(12) NOT NULL CHECK ("mode" IN ('assist', 'cover')),
  "assigned_at" timestamp NOT NULL DEFAULT now(),
  "revoked_at" timestamp
);
--> statement-breakpoint
CREATE INDEX "receiver_cashier_delegates_session_idx" ON "receiver_cashier_delegates" ("session_id");
--> statement-breakpoint
CREATE INDEX "receiver_cashier_delegates_user_idx" ON "receiver_cashier_delegates" ("delegate_id", "revoked_at");
