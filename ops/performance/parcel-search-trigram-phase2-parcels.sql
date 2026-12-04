-- Parcel search, phase 2: trigram indexes on the parcel columns that search reads.
-- PREREQUISITE: phase 1 is built and valid.
-- Within five minutes of all eleven search indexes becoming valid, each API process switches
-- parcel search to its index-friendly form (parcel-search-index-readiness.ts); until then it
-- keeps the scan form, which ignores these indexes. PARCEL_SEARCH_TRIGRAM=0 keeps the scan form.
--
-- Each index adds work to every parcel insert and to updates of the indexed columns. Record
-- parcel write latency, WAL rate and disk use on staging before and after.
--
-- Run with psql OUTSIDE a transaction:
--   psql -X -v ON_ERROR_STOP=1 "$DATABASE_URL" -f ops/performance/parcel-search-trigram-phase2-parcels.sql
\set ON_ERROR_STOP on
SET lock_timeout = 0;
SET statement_timeout = '120min';
SET maintenance_work_mem = '256MB';

DO $$
BEGIN
  IF (
    SELECT count(*) FROM pg_index i JOIN pg_class c ON c.oid = i.indexrelid
    WHERE c.relname IN (
    'customers_fullname_trgm_idx',
    'customers_telephone_trgm_idx',
    'customers_telephone2_trgm_idx')
      AND i.indisvalid AND i.indisready
  ) <> 3 THEN
    RAISE EXCEPTION 'Phase 1 customer trigram indexes are missing or invalid. Run phase 1 first.';
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_index i JOIN pg_class c ON c.oid = i.indexrelid
    WHERE c.relname IN (
    'parcels_booking_code_trgm_idx',
    'parcels_tracking_code_trgm_idx',
    'parcels_return_tag_trgm_idx',
    'parcels_staff_name_trgm_idx',
    'parcels_sender_name_trgm_idx',
    'parcels_receiver_name_trgm_idx',
    'parcels_second_receiver_name_trgm_idx',
    'parcels_second_receiver_idx')
      AND NOT (i.indisvalid AND i.indisready)
  ) THEN
    RAISE EXCEPTION 'An INVALID parcel search index exists. Run parcel-search-trigram-rollback.sql, then retry.';
  END IF;
END $$;

CREATE INDEX CONCURRENTLY IF NOT EXISTS parcels_booking_code_trgm_idx
  ON public.parcels USING gin (booking_code gin_trgm_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS parcels_tracking_code_trgm_idx
  ON public.parcels USING gin (tracking_code gin_trgm_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS parcels_return_tag_trgm_idx
  ON public.parcels USING gin (return_tag gin_trgm_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS parcels_staff_name_trgm_idx
  ON public.parcels USING gin (related_staff_name_snapshot gin_trgm_ops);
-- Name searches compare the trimmed snapshot, so the indexes cover btrim(...).
CREATE INDEX CONCURRENTLY IF NOT EXISTS parcels_sender_name_trgm_idx
  ON public.parcels USING gin (btrim(sender_name_snapshot) gin_trgm_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS parcels_receiver_name_trgm_idx
  ON public.parcels USING gin (btrim(receiver_name_snapshot) gin_trgm_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS parcels_second_receiver_name_trgm_idx
  ON public.parcels USING gin (btrim(second_receiver_name_snapshot) gin_trgm_ops);
-- sender_id and receiver_id already have btree indexes; the second receiver did not.
CREATE INDEX CONCURRENTLY IF NOT EXISTS parcels_second_receiver_idx
  ON public.parcels USING btree (second_receiver_id);

ANALYZE public.parcels;
