-- Staging candidate. Run with psql outside an explicit transaction.
-- Verify indisvalid/indisready before testing application traffic.
\set ON_ERROR_STOP on
SET lock_timeout = '2s';
SET statement_timeout = '10min';

CREATE INDEX CONCURRENTLY parcels_company_destination_status_created_id_idx
  ON public.parcels (company_id, destination_id, status, created_at, id)
  WHERE NOT is_deleted;
