import { sql } from '@/db/config';
import type { ParcelSearchMode } from './parcel-list-search';

/** Built by ops/performance/parcel-search-trigram-phase{1,2}-*.sql; all must be valid. */
export const PARCEL_SEARCH_INDEXES = [
  'customers_fullname_trgm_idx',
  'customers_telephone_trgm_idx',
  'customers_telephone2_trgm_idx',
  'parcels_booking_code_trgm_idx',
  'parcels_tracking_code_trgm_idx',
  'parcels_return_tag_trgm_idx',
  'parcels_staff_name_trgm_idx',
  'parcels_sender_name_trgm_idx',
  'parcels_receiver_name_trgm_idx',
  'parcels_second_receiver_name_trgm_idx',
  'parcels_second_receiver_idx',
] as const;

export const PARCEL_SEARCH_INDEX_CHECK_MS = 5 * 60_000;

type Options = {
  countValidIndexes: () => Promise<number>;
  enabled: () => boolean;
  now?: () => number;
};

/**
 * Picks the parcel search mode from the indexes that exist right now. The first search waits for
 * one catalog read; later searches use the cached answer and refresh it in the background every
 * five minutes, so building or dropping the indexes takes effect without a deploy. Any failure
 * falls back to `scan`, which is correct with or without the indexes.
 */
export function createParcelSearchModeResolver({
  countValidIndexes,
  enabled,
  now = Date.now,
}: Options) {
  let cached: { mode: ParcelSearchMode; checkedAt: number } | undefined;
  let refreshing: Promise<ParcelSearchMode> | undefined;

  const refresh = () =>
    (refreshing ??= countValidIndexes()
      .then((valid) => (valid === PARCEL_SEARCH_INDEXES.length ? 'indexed' : 'scan'))
      .catch((): ParcelSearchMode => 'scan')
      .then((mode) => {
        cached = { mode, checkedAt: now() };
        return mode;
      })
      .finally(() => {
        refreshing = undefined;
      }));

  return {
    async resolve(): Promise<ParcelSearchMode> {
      if (!enabled()) return 'scan';
      if (!cached) return refresh();
      if (now() - cached.checkedAt >= PARCEL_SEARCH_INDEX_CHECK_MS) void refresh();
      return cached.mode;
    },
    reset() {
      cached = undefined;
    },
  };
}

async function countValidIndexes() {
  const [row] = await sql<{ valid: number }[]>`
    select count(*)::int as valid
    from pg_index i
    join pg_class c on c.oid = i.indexrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = current_schema()
      and c.relname = any(${sql.array([...PARCEL_SEARCH_INDEXES])}::text[])
      and i.indisvalid and i.indisready
  `;
  return row?.valid ?? 0;
}

/** `PARCEL_SEARCH_TRIGRAM=0` keeps the scan search even when the indexes exist. */
export const parcelSearchMode = createParcelSearchModeResolver({
  countValidIndexes,
  enabled: () => process.env.PARCEL_SEARCH_TRIGRAM !== '0',
});
