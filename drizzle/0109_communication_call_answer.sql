ALTER TABLE "comm_call_sessions" ADD COLUMN IF NOT EXISTS "answered_at" timestamp;
--> statement-breakpoint
ALTER TABLE "comm_call_sessions" ADD COLUMN IF NOT EXISTS "answered_by_user_id" varchar(25) REFERENCES "users"("id");
--> statement-breakpoint
ALTER TABLE "comm_call_sessions" ADD COLUMN IF NOT EXISTS "answer_key" varchar(36);
