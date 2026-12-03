CREATE TABLE "parcel_return_handovers" (
  "parcel_id" varchar(25) PRIMARY KEY REFERENCES "parcels" ("id"),
  "arrived_at" timestamptz NOT NULL DEFAULT now(),
  "arrived_by" varchar(25) NOT NULL REFERENCES "users" ("id"),
  "delivered_at" timestamptz,
  "delivered_by" varchar(25) REFERENCES "users" ("id"),
  "sender_id" varchar(25) REFERENCES "customers" ("id"),
  "signature_image" text,
  "cashier_session_id" varchar(25) REFERENCES "cashier_sessions_enhanced" ("id"),
  "principal_payment_id" varchar(25) REFERENCES "payments" ("id"),
  "return_payment_id" varchar(25) REFERENCES "payments" ("id"),
  CONSTRAINT "parcel_return_handover_delivery_check" CHECK (
    ("delivered_at" IS NULL AND "delivered_by" IS NULL AND "sender_id" IS NULL
      AND "signature_image" IS NULL AND "cashier_session_id" IS NULL AND "principal_payment_id" IS NULL AND "return_payment_id" IS NULL)
    OR ("delivered_at" IS NOT NULL AND "delivered_by" IS NOT NULL AND "sender_id" IS NOT NULL
      AND "signature_image" IS NOT NULL AND "delivered_at" >= "arrived_at"
      AND ("cashier_session_id" IS NOT NULL) = ("principal_payment_id" IS NOT NULL OR "return_payment_id" IS NOT NULL))
  )
);
