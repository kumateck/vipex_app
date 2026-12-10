CREATE TABLE IF NOT EXISTS "comm_message_reports" (
  "id" varchar(25) PRIMARY KEY NOT NULL,
  "company_id" varchar(25) NOT NULL REFERENCES "companies"("id"),
  "message_id" varchar(25) NOT NULL REFERENCES "comm_messages"("id"),
  "thread_id" varchar(25) NOT NULL REFERENCES "comm_threads"("id"),
  "sender_user_id" varchar(25) REFERENCES "users"("id"),
  "reporter_user_id" varchar(25) NOT NULL REFERENCES "users"("id"),
  "reason" varchar(32) NOT NULL,
  "note" text,
  "message_type" varchar(20) NOT NULL,
  "message_body" text,
  "status" varchar(16) DEFAULT 'open' NOT NULL,
  "reviewed_by_user_id" varchar(25) REFERENCES "users"("id"),
  "reviewed_at" timestamp,
  "created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "comm_message_reports_message_reporter_uq" ON "comm_message_reports" ("message_id","reporter_user_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "comm_message_reports_company_status_idx" ON "comm_message_reports" ("company_id","status","created_at");
