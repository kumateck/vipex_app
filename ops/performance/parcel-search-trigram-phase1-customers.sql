-- Parcel search, phase 1: trigram indexes on customer name and phones.
-- Helps the current parcel search immediately: its name/phone subqueries stop scanning every
-- customer. No application change is needed. Staging first; production needs separate approval.
--
-- Run with psql OUTSIDE a transaction (CREATE INDEX CONCURRENTLY cannot run inside one):
--   psql -X -v ON_ERROR_STOP=1 "$DATABASE_URL" -f ops/performance/parcel-search-trigram-phase1-customers.sql
-- Then run parcel-search-trigram-verify.sql. Undo with parcel-search-trigram-rollback.sql.
\set ON_ERROR_STOP on
-- Concurrent builds take a lock that does not block reads or writes, but they wait for older
-- transactions to finish. A lock timeout would abort that wait and leave an INVALID index.
SET lock_timeout = 0;
SET statement_timeout = '60min';
SET maintenance_work_mem = '256MB';

-- pg_trgm ships with PostgreSQL and is a trusted extension: the database owner can create it.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- IF NOT EXISTS would silently keep a broken index left by a cancelled build, so stop instead.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_index i JOIN pg_class c ON c.oid = i.indexrelid
    WHERE c.relname IN (
    'customers_fullname_trgm_idx',
    'customers_telephone_trgm_idx',
    'customers_telephone2_trgm_idx')
      AND NOT (i.indisvalid AND i.indisready)
  ) THEN
    RAISE EXCEPTION 'An INVALID customer trigram index exists. Run parcel-search-trigram-rollback.sql, then retry.';
  END IF;
END $$;

CREATE INDEX CONCURRENTLY IF NOT EXISTS customers_fullname_trgm_idx
  ON public.customers USING gin (fullname gin_trgm_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS customers_telephone_trgm_idx
  ON public.customers USING gin (telephone gin_trgm_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS customers_telephone2_trgm_idx
  ON public.customers USING gin (telephone2 gin_trgm_ops);

ANALYZE public.customers;
