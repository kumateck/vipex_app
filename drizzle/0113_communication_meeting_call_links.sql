ALTER TABLE "comm_meetings" ADD COLUMN IF NOT EXISTS "call_id" varchar(25) REFERENCES "comm_call_sessions"("id");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "comm_meetings_call_uq" ON "comm_meetings" ("call_id") WHERE "call_id" IS NOT NULL;
--> statement-breakpoint
ALTER TABLE "comm_meetings" ADD COLUMN IF NOT EXISTS "recurrence" varchar(16) DEFAULT 'none' NOT NULL;
--> statement-breakpoint
ALTER TABLE "comm_meetings" ADD COLUMN IF NOT EXISTS "recurrence_until" timestamp;
