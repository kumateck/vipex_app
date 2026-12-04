-- Groups the drafts saved together by one multiple-receiver self-service submission.
-- Nullable: single-receiver drafts and drafts created before this migration have no group.
ALTER TABLE "self_service_booking_drafts" ADD COLUMN IF NOT EXISTS "group_id" uuid;
ALTER TABLE "self_service_booking_drafts" ADD COLUMN IF NOT EXISTS "group_position" smallint;
ALTER TABLE "self_service_booking_drafts" ADD COLUMN IF NOT EXISTS "group_size" smallint;
CREATE INDEX IF NOT EXISTS "self_service_drafts_group_idx"
  ON "self_service_booking_drafts" ("group_id") WHERE "group_id" IS NOT NULL;
