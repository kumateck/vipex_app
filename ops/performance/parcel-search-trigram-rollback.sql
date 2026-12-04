-- Removes every parcel search trigram index (valid or left INVALID by a cancelled build).
-- Safe while the app runs: concurrent drops do not block reads or writes.
-- API processes notice the missing indexes within five minutes and return to the scan search;
-- until then searches are slower, not wrong. To avoid that window, deploy with
-- PARCEL_SEARCH_TRIGRAM=0 first.
-- The pg_trgm extension is left installed; it costs nothing unused.
--   psql -X -v ON_ERROR_STOP=1 "$DATABASE_URL" -f ops/performance/parcel-search-trigram-rollback.sql
\set ON_ERROR_STOP on
SET lock_timeout = 0;
SET statement_timeout = '30min';

DROP INDEX CONCURRENTLY IF EXISTS public.parcels_second_receiver_idx;
DROP INDEX CONCURRENTLY IF EXISTS public.parcels_second_receiver_name_trgm_idx;
DROP INDEX CONCURRENTLY IF EXISTS public.parcels_receiver_name_trgm_idx;
DROP INDEX CONCURRENTLY IF EXISTS public.parcels_sender_name_trgm_idx;
DROP INDEX CONCURRENTLY IF EXISTS public.parcels_staff_name_trgm_idx;
DROP INDEX CONCURRENTLY IF EXISTS public.parcels_return_tag_trgm_idx;
DROP INDEX CONCURRENTLY IF EXISTS public.parcels_tracking_code_trgm_idx;
DROP INDEX CONCURRENTLY IF EXISTS public.parcels_booking_code_trgm_idx;
DROP INDEX CONCURRENTLY IF EXISTS public.customers_telephone2_trgm_idx;
DROP INDEX CONCURRENTLY IF EXISTS public.customers_telephone_trgm_idx;
DROP INDEX CONCURRENTLY IF EXISTS public.customers_fullname_trgm_idx;
