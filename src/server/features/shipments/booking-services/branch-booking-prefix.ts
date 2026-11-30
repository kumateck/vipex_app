import { asc, eq, sql } from 'drizzle-orm';
import { branches } from '@/db/schemas';
import type { db } from '@/db/config';
import { Conflict, NotFound } from '@/server/utils/http-error';

type DbTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
type BookingBranch = Pick<
  typeof branches.$inferSelect,
  'id' | 'name' | 'bookingCodePrefix' | 'isDeleted'
>;

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function branchLetters(name: string) {
  return name
    .normalize('NFKD')
    .toUpperCase()
    .replace(/[^A-Z]/g, '');
}

export function assignBranchBookingPrefixes(rows: BookingBranch[]) {
  const prefixes = new Map<string, string>();
  const used = new Set(
    rows.flatMap((row) => (row.bookingCodePrefix ? [row.bookingCodePrefix] : [])),
  );
  const pending = rows.filter((row) => !row.isDeleted && !row.bookingCodePrefix);
  const assign = (id: string, prefix: string) => {
    used.add(prefix);
    prefixes.set(id, prefix);
  };

  // Reserve natural prefixes before assigning alternatives to colliding names.
  for (const row of pending) {
    const prefix = branchLetters(row.name).slice(0, 2);
    if (prefix.length === 2 && !used.has(prefix)) assign(row.id, prefix);
  }
  for (const row of pending) {
    if (prefixes.has(row.id)) continue;
    const letters = branchLetters(row.name);
    const first = letters[0] ?? 'X';
    const availableFor = (initial: string, endings: string) =>
      Array.from(endings, (ending) => initial + ending).find((code) => !used.has(code));
    const prefix =
      availableFor(first, letters.slice(2) + alphabet) ??
      Array.from(alphabet, (initial) => availableFor(initial, alphabet)).find(Boolean);
    if (!prefix) break;
    assign(row.id, prefix);
  }
  return prefixes;
}

export async function getBranchBookingPrefix(
  tx: DbTransaction,
  companyId: string,
  branchId: string,
) {
  const [current] = await tx
    .select({
      bookingCodePrefix: branches.bookingCodePrefix,
      companyId: branches.companyId,
      isDeleted: branches.isDeleted,
    })
    .from(branches)
    .where(eq(branches.id, branchId))
    .limit(1);
  if (!current || current.companyId !== companyId || current.isDeleted)
    throw NotFound('Source branch not found');
  if (current.bookingCodePrefix) return current.bookingCodePrefix;

  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`branch-booking-prefix:${companyId}`}, 0))`,
  );
  const rows = await tx
    .select({
      id: branches.id,
      name: branches.name,
      bookingCodePrefix: branches.bookingCodePrefix,
      isDeleted: branches.isDeleted,
    })
    .from(branches)
    .where(eq(branches.companyId, companyId))
    .orderBy(asc(branches.createdAt), asc(branches.id));
  const source = rows.find((row) => row.id === branchId);
  if (!source || source.isDeleted) throw NotFound('Source branch not found');
  if (source.bookingCodePrefix) return source.bookingCodePrefix;

  const prefix = assignBranchBookingPrefixes(rows).get(branchId);
  if (!prefix) throw Conflict('No two-letter booking code is available for this branch');
  await tx.update(branches).set({ bookingCodePrefix: prefix }).where(eq(branches.id, branchId));
  return prefix;
}
