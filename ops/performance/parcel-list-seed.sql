-- Synthetic parcel data at production volume for parcel list query plans (EXPLAIN only).
-- Never run against a real database: it refuses unless the database name contains "perf".
--
--   createdb vipex_list_perf
--   pg_dump --schema-only --no-owner --no-privileges <migrated test db> | psql vipex_list_perf
--   psql -X -v ON_ERROR_STOP=1 vipex_list_perf -f ops/performance/parcel-list-seed.sql
--   psql -X -v ON_ERROR_STOP=1 vipex_list_perf -f ops/performance/parcel-search-trigram-phase1-customers.sql
--
-- Volumes follow production on 2026-12-05: ~120k parcels, ~110k consignment items, one booking
-- per parcel, ~35k deliveries, ~15k pickup queue tickets. Branch perf-b01 is the busiest
-- destination, with ~13k parcels awaiting pickup (the Shelf Picker list).
\set ON_ERROR_STOP on
DO $$
BEGIN
  IF current_database() NOT LIKE '%perf%' THEN
    RAISE EXCEPTION 'Refusing to seed %: the database name must contain "perf"', current_database();
  END IF;
END $$;

-- Synthetic rows only: skip triggers and foreign-key checks while loading.
SET session_replication_role = replica;

INSERT INTO companies (id, name, type, code, created_by)
VALUES ('perf-company', 'Perf company', 'test', 'PERF', 'perf-u001');

INSERT INTO branches (id, company_id, name, created_by)
SELECT 'perf-b' || lpad(g::text, 2, '0'), 'perf-company', 'Branch ' || g, 'perf-u001'
FROM generate_series(1, 30) g;

INSERT INTO locations (id, company_id, branch_id, name, created_by, use_pickup_queue, can_receive)
SELECT 'perf-l' || lpad(g::text, 2, '0'), 'perf-company', 'perf-b' || lpad(g::text, 2, '0'),
  'Office ' || g, 'perf-u001', g <= 5, true
FROM generate_series(1, 30) g;

INSERT INTO roles (id, company_id, name, created_by)
VALUES ('perf-role', 'perf-company', 'Perf role', 'perf-u001');

INSERT INTO users (id, fullname, telephone, email, role_id, company_id, branch_id, created_by)
SELECT 'perf-u' || lpad(g::text, 3, '0'), 'Staff ' || g, '0200' || lpad(g::text, 6, '0'),
  'perf-u' || g || '@example.test', 'perf-role', 'perf-company',
  'perf-b' || lpad((1 + g % 30)::text, 2, '0'), 'perf-u001'
FROM generate_series(1, 300) g;

-- Names from small pools so a first name matches a realistic share of parcels.
INSERT INTO customers (id, company_id, fullname, telephone, created_by)
SELECT 'perf-c' || lpad(g::text, 6, '0'), 'perf-company',
  (array['Kwame','Ama','Kofi','Akosua','Yaw','Abena','Kojo','Efua','Kwesi','Adwoa','Kwabena',
         'Afia','Kwaku','Akua','Fiifi','Esi','Nana','Yaa','Selorm','Dzifa'])[1 + g % 20]
  || ' ' ||
  (array['Mensah','Owusu','Boateng','Asante','Osei','Agyeman','Appiah','Ofori','Darko','Amoah',
         'Addo','Badu','Quaye','Tetteh','Annan','Sarpong','Frimpong','Gyamfi','Antwi','Bonsu',
         'Acheampong','Nkrumah','Ansah','Danso','Wiredu','Yeboah','Kyei','Larbi','Opoku','Ampofo'])[1 + (g / 20) % 30]
  || ' ' || g,
  '024' || lpad(g::text, 7, '0'), 'perf-u001'
FROM generate_series(1, 80000) g;

INSERT INTO bookings (id, company_id, source_id, created_by, created_at)
SELECT 'perf-k' || lpad(g::text, 6, '0'), 'perf-company',
  'perf-b' || lpad((1 + (g * 7) % 30)::text, 2, '0'), 'perf-u001',
  timestamp '2025-06-01' + (g * interval '2 minutes')
FROM generate_series(1, 120000) g;

-- Statuses: most old parcels delivered; recent ones in transit or awaiting pickup.
INSERT INTO parcels (
  id, company_id, source_id, destination_id, booking_id, booking_code, tracking_code,
  sender_id, receiver_id, sender_name_snapshot, receiver_name_snapshot, parcel_details,
  parcel_content, status, pickup_location_id, shelf_picker_staff_id, charge_psw,
  planned_tobepaid_psw, received_at, created_by, created_at, updated_at
)
SELECT 'perf-p' || lpad(g::text, 6, '0'), 'perf-company',
  'perf-b' || lpad((1 + (g * 7) % 30)::text, 2, '0'),
  dest, 'perf-k' || lpad(g::text, 6, '0'), 'BK' || lpad(g::text, 8, '0'),
  'TR' || lpad(g::text, 8, '0'),
  'perf-c' || lpad((1 + (g * 13) % 80000)::text, 6, '0'),
  'perf-c' || lpad((1 + (g * 31) % 80000)::text, 6, '0'),
  '', '', 'Parcel ' || g, 'Documents', status,
  CASE WHEN status = 5 THEN 'perf-l' || substr(dest, 7) END,
  CASE WHEN status = 5 AND g % 3 = 0 THEN 'perf-u' || lpad((1 + g % 300)::text, 3, '0') END,
  2000, CASE g % 3 WHEN 0 THEN 0 WHEN 1 THEN 2000 ELSE 1000 END,
  CASE WHEN status IN (1, 2, 4) THEN NULL ELSE created + interval '1 day' END,
  'perf-u' || lpad((1 + g % 300)::text, 3, '0'), created, created + interval '1 day'
FROM (
  SELECT g,
    timestamp '2025-06-01' + (g * interval '2 minutes') AS created,
    CASE WHEN g % 100 < 30 THEN 'perf-b01'
         ELSE 'perf-b' || lpad((1 + (g * 11) % 30)::text, 2, '0') END AS dest,
    CASE WHEN g > 100000 AND g % 100 < 30 THEN 5
         WHEN g > 100000 THEN (array[1, 2, 4, 5, 9])[1 + g % 5]
         WHEN g % 100 < 13 THEN 5
         ELSE (array[6, 7, 8, 10])[1 + g % 4] END AS status
  FROM generate_series(1, 120000) g
) seeded;
-- Name snapshots, as the customer-name trigger would have written them.
UPDATE parcels p SET sender_name_snapshot = s.fullname, receiver_name_snapshot = r.fullname
FROM customers s, customers r
WHERE p.company_id = 'perf-company' AND s.id = p.sender_id AND r.id = p.receiver_id;

INSERT INTO consignments (id, company_id, source_id, destination_id, consignment_date,
  serial_for_day, code, created_by, created_at)
SELECT 'perf-g' || lpad(g::text, 5, '0'), 'perf-company',
  'perf-b' || lpad((1 + g % 30)::text, 2, '0'), 'perf-b' || lpad((1 + (g * 11) % 30)::text, 2, '0'),
  date '2025-06-01' + (g / 20), 1 + g % 20, to_char(date '2025-06-01' + (g / 20), 'YYYYMMDD') || '-' || (1 + g % 20),
  'perf-u001', timestamp '2025-06-01' + (g / 20) * interval '1 day' + interval '9 hours'
FROM generate_series(0, 7999) g;

INSERT INTO consignment_items (consignment_id, parcel_id, added_at)
SELECT 'perf-g' || lpad(((g - 1) / 14)::text, 5, '0'), 'perf-p' || lpad(g::text, 6, '0'),
  timestamp '2025-06-01' + (g * interval '2 minutes')
FROM generate_series(1, 110000) g;

INSERT INTO deliveries (id, parcel_id, status, returned_at, dropoff_address, rider_user_id,
  charge_psw, created_by)
SELECT 'perf-d' || lpad(g::text, 6, '0'), 'perf-p' || lpad((g * 3)::text, 6, '0'),
  CASE WHEN g % 10 = 0 THEN 'RETURNED_TO_OFFICE' ELSE 'DELIVERED' END,
  CASE WHEN g % 10 = 0 THEN timestamp '2025-07-01' + g * interval '5 minutes' END,
  'Address ' || g, 'perf-u' || lpad((1 + g % 300)::text, 3, '0'), 1500, 'perf-u001'
FROM generate_series(1, 35000) g;

-- Pickup queue tickets for awaiting-pickup parcels at queue-enabled offices, mostly ended.
INSERT INTO pickup_queues (id, company_id, branch_id, location_id, parcel_id, picker_staff_id,
  payment_bucket, queue_date, queue_number, queue_code, queued_by, queued_at, ended_at)
SELECT 'perf-q' || lpad(n::text, 6, '0'), 'perf-company', p.destination_id, p.pickup_location_id,
  p.id, 'perf-u' || lpad((1 + n % 300)::text, 3, '0'), 'RP',
  CASE WHEN n % 50 = 0 THEN date_trunc('day', now() AT TIME ZONE 'UTC') ELSE p.created_at::date + 2 END,
  n, 'PQ-' || n, 'perf-u001', p.created_at + interval '2 days',
  CASE WHEN n % 50 = 0 THEN NULL ELSE p.created_at + interval '2 days 1 hour' END
FROM (
  SELECT p.*, row_number() OVER (ORDER BY p.id) AS n
  FROM parcels p
  WHERE p.company_id = 'perf-company' AND p.status = 5
    AND p.destination_id IN ('perf-b01', 'perf-b02', 'perf-b03', 'perf-b04', 'perf-b05')
) p
WHERE n <= 15000;

INSERT INTO parcel_internal_holders (parcel_id, company_id, branch_id, holder_type, updated_by)
SELECT id, company_id, destination_id, 1, 'perf-u001'
FROM parcels WHERE company_id = 'perf-company' AND status IN (3, 5, 9);

SET session_replication_role = origin;
ANALYZE;
