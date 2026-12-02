import postgres from 'postgres';
import { getBookingBranchCode } from '../src/shared/shipments/booking-reference-format';
import {
  bookingPrefixCapacityQuery,
  bookingPrefixCapacityWarning,
  bookingReferenceCapacityQuery,
  bookingReferenceCapacityWarning,
} from '../src/server/features/booking-references/capacity-query';

const mode = Bun.argv[2] ?? 'audit';
if (mode !== 'audit' && mode !== 'activate' && mode !== 'pause') {
  throw new Error('Use audit, activate, or pause');
}
const includeSample = mode === 'audit' && Bun.argv[3] === '--sample';
const url = process.env.BOOKING_REFERENCE_DATABASE_URL;
if (!url) throw new Error('Set BOOKING_REFERENCE_DATABASE_URL explicitly');
const client = postgres(url, { max: 1 });

const proposed = [
  ['Accra', 'Circle Kumasi Office', 'ACK'],
  ['Accra', 'Circle Sunyani Old Office', 'ACS'],
  ['Kumasi', 'Asafo', 'KAS'],
  ['Kumasi', 'Anloga Junction', 'KAJ'],
  ['Kumasi', 'Mbrom', 'KMB'],
  ['Sunyani', 'VIP Bus Terminal', 'SVT'],
  ['Tamale', 'VIP Bus Terminal', 'TVT'],
  ['Techiman', 'Techiman Market', 'TMK'],
] as const;
const normalizeName = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase();

// Postgres.js transaction clients support the tag at runtime but its types omit the call signatures.
type SqlTag = <T extends readonly object[] = postgres.Row[]>(
  template: TemplateStringsArray,
  ...parameters: readonly postgres.ParameterOrFragment<never>[]
) => postgres.PendingQuery<T>;
type AuditSql = postgres.TransactionSql & SqlTag;

const currentPattern = '^[A-Z]{3}[1-9OND][0-9]{5}[A-Z]$';
const legacyPattern = '^([A-Z]{2,3}[1-9]{7}[A-Z]|B[0-9]{11,})$';

async function sampleExceptions(tx: AuditSql) {
  return tx`
    WITH parcel_refs AS (
      SELECT id, company_id, is_deleted, booking_code AS raw,
        upper(regexp_replace(booking_code, '[[:space:]]+', '', 'g')) AS normalized,
        count(*) OVER (PARTITION BY booking_code) AS exact_count
      FROM parcels
    ), tagged AS (
      SELECT *, count(*) OVER (PARTITION BY normalized) AS normalized_count FROM parcel_refs
    )
    SELECT id AS parcel_id, company_id, is_deleted, raw AS booking_code,
      coalesce(normalized, '') = '' AS missing,
      (normalized <> '' AND exact_count > 1) AS exact_duplicate,
      (normalized <> '' AND normalized_count > exact_count) AS normalization_variant,
      (normalized <> '' AND raw !~ ${currentPattern} AND raw !~ ${legacyPattern}) AS unexpected_format
    FROM tagged
    WHERE coalesce(normalized, '') = '' OR normalized_count > 1
      OR (raw !~ ${currentPattern} AND raw !~ ${legacyPattern})
    ORDER BY normalized, raw, company_id, id
    LIMIT 100
  `;
}

async function collectAudit(transaction: postgres.TransactionSql) {
  const tx = transaction as AuditSql;
  const [tables] = await tx`
    SELECT to_regclass('booking_references') IS NOT NULL AS has_registry,
      to_regclass('booking_location_prefixes') IS NOT NULL AS has_prefixes
  `;
  const coverage = tables?.has_registry
    ? tx`(SELECT count(*)::int FROM parcel_refs r LEFT JOIN booking_references b ON b.code = r.normalized
        WHERE r.normalized <> '' AND b.code IS NULL)`
    : tx`null::int`;
  const prefix = tables?.has_prefixes ? tx`p.prefix` : tx`null::text`;
  const prefixJoin = tables?.has_prefixes
    ? tx`LEFT JOIN booking_location_prefixes p ON p.location_id = l.id AND p.retired_at IS NULL`
    : tx``;
  const [counts] = await tx`
    WITH parcel_refs AS (
      SELECT booking_code AS raw, upper(regexp_replace(booking_code, '[[:space:]]+', '', 'g')) AS normalized
      FROM parcels
    ), exact_groups AS (
      SELECT raw FROM parcel_refs WHERE normalized <> '' GROUP BY raw HAVING count(*) > 1
    ), normalized_groups AS (
      SELECT normalized FROM parcel_refs WHERE normalized <> '' GROUP BY normalized HAVING count(DISTINCT raw) > 1
    )
    SELECT
      (SELECT count(*)::int FROM parcel_refs) AS parcels,
      (SELECT count(*)::int FROM exact_groups) AS exact_duplicate_groups,
      (SELECT count(*)::int FROM normalized_groups) AS case_or_whitespace_variant_groups,
      (SELECT count(*)::int FROM parcel_refs WHERE normalized = '' OR normalized IS NULL) AS empty_references,
      (SELECT count(*)::int FROM parcel_refs WHERE normalized <> '' AND raw !~ ${currentPattern}) AS outside_new_format,
      (SELECT count(*)::int FROM parcel_refs WHERE normalized <> ''
        AND raw !~ ${currentPattern} AND raw !~ ${legacyPattern}) AS unexpected_historical_format,
      ${coverage} AS unreserved_references
  `;

  const locations = await tx<
    {
      id: string;
      company_id: string;
      branch: string;
      name: string;
      prefix: string | null;
      can_send: boolean;
    }[]
  >`
    SELECT l.id, l.company_id, b.name AS branch, l.name, ${prefix} AS prefix, l.can_send
    FROM locations l
    JOIN branches b ON b.id = l.branch_id AND b.company_id = l.company_id
    ${prefixJoin}
    WHERE NOT l.is_deleted AND NOT b.is_deleted
    ORDER BY l.company_id, b.name, l.name
  `;
  const blockedSendingLocations = locations.filter(
    (l) => l.can_send && (!l.prefix || l.prefix[0] !== getBookingBranchCode(l.branch)),
  );
  const mappings = proposed.map(([branch, name, proposedPrefix]) => ({
    branch,
    location: name,
    proposedPrefix,
    matches: locations
      .filter(
        (l) =>
          normalizeName(l.branch) === normalizeName(branch) &&
          normalizeName(l.name) === normalizeName(name),
      )
      .map((l) => ({ locationId: l.id, companyId: l.company_id, approvedPrefix: l.prefix })),
  }));
  const capacity = tables?.has_registry ? await tx.unsafe(bookingReferenceCapacityQuery) : [];
  const prefixCapacity = tables?.has_prefixes ? await tx.unsafe(bookingPrefixCapacityQuery) : [];
  return {
    counts,
    ...(includeSample ? { exceptionSample: await sampleExceptions(tx) } : {}),
    mappings,
    blockedSendingLocations,
    capacityAlerts: [
      ...capacity.filter((pool) => pool.remaining <= bookingReferenceCapacityWarning),
      ...prefixCapacity.filter((pool) => pool.remaining <= bookingPrefixCapacityWarning),
    ],
  };
}

try {
  const result =
    mode === 'audit'
      ? await client.begin('isolation level repeatable read read only', collectAudit)
      : await client.begin(async (transaction) => {
          const tx = transaction as AuditSql;
          const [settings] =
            await tx`select enabled, activated_at from booking_reference_settings where id = 1 for update`;
          if (!settings) throw new Error('Booking reference migration has not been applied');
          if (mode === 'pause') {
            if (!settings.activated_at)
              throw new Error('Booking references have not been activated');
            await tx`update booking_reference_settings set enabled = false where id = 1`;
            return { enabled: false, paused: true };
          }
          const report = await collectAudit(tx);
          if (report.blockedSendingLocations.length || report.counts?.unreserved_references !== 0) {
            console.log(JSON.stringify(report, null, 2));
            throw new Error(
              'Resolve the reported sending locations and registry coverage before activation',
            );
          }
          await tx`update booking_reference_settings set enabled = true, activated_at = coalesce(activated_at, now()) where id = 1`;
          return { enabled: true, ...report };
        });
  console.log(JSON.stringify(result, null, 2));
  if ('capacityAlerts' in result && result.capacityAlerts.length) {
    console.warn('Some booking reference pools have reached 80% capacity');
    if (mode === 'audit') process.exitCode = 2;
  }
} finally {
  await client.end();
}
