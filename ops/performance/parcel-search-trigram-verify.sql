-- Read-only check of the parcel search trigram indexes: present, valid, size and use.
--   psql -X "$DATABASE_URL" -f ops/performance/parcel-search-trigram-verify.sql
-- Every listed index must show valid = t and ready = t. "missing" rows are not built yet.
\set ON_ERROR_STOP on
SELECT expected.name AS index_name,
  CASE WHEN c.oid IS NULL THEN 'missing' ELSE 'present' END AS state,
  i.indisvalid AS valid, i.indisready AS ready,
  pg_size_pretty(pg_relation_size(c.oid)) AS size,
  s.idx_scan AS scans_since_stats_reset
FROM (VALUES
  ('customers_fullname_trgm_idx'), ('customers_telephone_trgm_idx'),
  ('customers_telephone2_trgm_idx'), ('parcels_booking_code_trgm_idx'),
  ('parcels_tracking_code_trgm_idx'), ('parcels_return_tag_trgm_idx'),
  ('parcels_staff_name_trgm_idx'), ('parcels_sender_name_trgm_idx'),
  ('parcels_receiver_name_trgm_idx'), ('parcels_second_receiver_name_trgm_idx'),
  ('parcels_second_receiver_idx')
) AS expected(name)
LEFT JOIN pg_class c ON c.relname = expected.name AND c.relkind = 'i'
LEFT JOIN pg_index i ON i.indexrelid = c.oid
LEFT JOIN pg_stat_user_indexes s ON s.indexrelid = c.oid
ORDER BY 1;

SELECT extname, extversion FROM pg_extension WHERE extname = 'pg_trgm';
