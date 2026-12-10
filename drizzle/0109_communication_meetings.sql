CREATE TABLE IF NOT EXISTS "comm_meetings" (
	"id" varchar(25) PRIMARY KEY NOT NULL,
	"company_id" varchar(25) NOT NULL REFERENCES "companies"("id"),
	"host_user_id" varchar(25) NOT NULL REFERENCES "users"("id"),
	"title" varchar(160) NOT NULL,
	"description" text,
	"call_type" varchar(10) DEFAULT 'video' NOT NULL,
	"status" varchar(20) DEFAULT 'scheduled' NOT NULL,
	"starts_at" timestamp,
	"duration_minutes" integer DEFAULT 60 NOT NULL,
	"join_code" varchar(32) NOT NULL,
	"allow_guests" boolean DEFAULT true NOT NULL,
	"started_at" timestamp,
	"ended_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "comm_meetings_join_code_uq" ON "comm_meetings" ("join_code");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "comm_meetings_company_starts_idx" ON "comm_meetings" ("company_id","starts_at");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "comm_meeting_invitees" (
	"id" varchar(25) PRIMARY KEY NOT NULL,
	"meeting_id" varchar(25) NOT NULL REFERENCES "comm_meetings"("id") ON DELETE CASCADE,
	"user_id" varchar(25) REFERENCES "users"("id"),
	"guest_name" varchar(120),
	"guest_email" varchar(255),
	"invite_token" varchar(64),
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "comm_meeting_invitees_meeting_user_uq" ON "comm_meeting_invitees" ("meeting_id","user_id");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "comm_meeting_invitees_token_uq" ON "comm_meeting_invitees" ("invite_token");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "comm_meeting_invitees_user_idx" ON "comm_meeting_invitees" ("user_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "comm_meeting_lobby_requests" (
	"id" varchar(25) PRIMARY KEY NOT NULL,
	"meeting_id" varchar(25) NOT NULL REFERENCES "comm_meetings"("id") ON DELETE CASCADE,
	"user_id" varchar(25) REFERENCES "users"("id"),
	"display_name" varchar(120) NOT NULL,
	"request_key" varchar(64) NOT NULL,
	"status" varchar(20) DEFAULT 'waiting' NOT NULL,
	"decided_by_user_id" varchar(25) REFERENCES "users"("id"),
	"decided_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "comm_meeting_lobby_requests_key_uq" ON "comm_meeting_lobby_requests" ("request_key");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "comm_meeting_lobby_requests_meeting_status_idx" ON "comm_meeting_lobby_requests" ("meeting_id","status");
