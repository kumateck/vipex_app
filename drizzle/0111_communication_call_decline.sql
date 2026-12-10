ALTER TABLE "comm_call_sessions" ADD COLUMN IF NOT EXISTS "declined_at" timestamp;
--> statement-breakpoint
ALTER TABLE "comm_call_sessions" ADD COLUMN IF NOT EXISTS "declined_by_user_id" varchar(25) REFERENCES "users"("id");
