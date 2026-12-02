import { and, asc, count, desc, eq, sql } from 'drizzle-orm';
import { db } from '@/db/config';
import { bookingLocationPrefixes, branches, locations } from '@/db/schemas';
import { activeLocationPrefixJoin, locationPrefixIssued } from '../booking-references';
import type { SortField } from '@/server/types/pagination.types';

type Executor = Pick<typeof db, 'select' | 'insert' | 'update'>;

export type ListLocationParams = {
  limit: number;
  offset: number;
  companyId?: string | null;
  branchId?: string | null;
  includeDeleted?: boolean | null;
  sort?: SortField[] | null;
};

export type LocationOptionRow = {
  id: string;
  name: string;
  telephone: string | null;
  branchId: string;
  canSend: boolean;
  canReceive: boolean;
  usePickupQueue: boolean;
};

export async function listLocationsRepo(p: ListLocationParams) {
  const where = [];
  if (p.companyId) where.push(eq(locations.companyId, p.companyId));
  if (p.branchId) where.push(eq(locations.branchId, p.branchId));
  if (!p.includeDeleted) where.push(eq(locations.isDeleted, false));
  const sort = p.sort ?? [];
  const orderBy = sort.length
    ? sort
        .map((s) => {
          if (s.field === 'createdAt')
            return s.direction === 'desc' ? desc(locations.createdAt) : asc(locations.createdAt);
          if (s.field === 'name')
            return s.direction === 'desc' ? desc(locations.name) : asc(locations.name);
          if (s.field === 'id')
            return s.direction === 'desc' ? desc(locations.id) : asc(locations.id);
          return null;
        })
        .filter((value): value is ReturnType<typeof asc> => value !== null)
    : [asc(locations.createdAt), asc(locations.id)];

  const [countRow] = await db
    .select({ c: count() })
    .from(locations)
    .where(where.length ? and(...where) : undefined);
  const totalRecords = Number((countRow?.c as unknown as bigint) ?? 0n);
  const rows = await db
    .select({
      id: locations.id,
      companyId: locations.companyId,
      branchId: locations.branchId,
      branch: {
        id: branches.id,
        name: branches.name,
      },
      name: locations.name,
      telephone: locations.telephone,
      bookingPrefix: bookingLocationPrefixes.prefix,
      bookingPrefixIssued: locationPrefixIssued,
      canSend: locations.canSend,
      canReceive: locations.canReceive,
      usePickupQueue: locations.usePickupQueue,
      isDeleted: locations.isDeleted,
      createdBy: locations.createdBy,
      createdAt: locations.createdAt,
      updatedAt: locations.updatedAt,
    })
    .from(locations)
    .leftJoin(branches, eq(locations.branchId, branches.id))
    .leftJoin(bookingLocationPrefixes, activeLocationPrefixJoin(locations.id))
    .where(where.length ? and(...where) : undefined)
    .orderBy(...orderBy)
    .limit(p.limit)
    .offset(p.offset);

  return { data: rows, totalRecords };
}

export async function getLocationRepo(id: string) {
  const [row] = await db
    .select({
      id: locations.id,
      companyId: locations.companyId,
      branchId: locations.branchId,
      branch: {
        id: branches.id,
        name: branches.name,
      },
      name: locations.name,
      telephone: locations.telephone,
      bookingPrefix: bookingLocationPrefixes.prefix,
      bookingPrefixIssued: locationPrefixIssued,
      canSend: locations.canSend,
      canReceive: locations.canReceive,
      usePickupQueue: locations.usePickupQueue,
      isDeleted: locations.isDeleted,
      createdBy: locations.createdBy,
      createdAt: locations.createdAt,
      updatedAt: locations.updatedAt,
    })
    .from(locations)
    .leftJoin(branches, eq(locations.branchId, branches.id))
    .leftJoin(bookingLocationPrefixes, activeLocationPrefixJoin(locations.id))
    .where(eq(locations.id, id))
    .limit(1);
  return row ?? null;
}

export async function listLocationOptionsRepo(p: {
  companyId?: string | null;
  branchId?: string | null;
  search?: string | null;
  canSend?: boolean;
  canReceive?: boolean;
  includeDeleted?: boolean | null;
}): Promise<LocationOptionRow[]> {
  const where = [];
  if (p.companyId) where.push(eq(locations.companyId, p.companyId));
  if (p.branchId) where.push(eq(locations.branchId, p.branchId));
  if (!p.includeDeleted) where.push(eq(locations.isDeleted, false));
  if (p.canSend !== undefined) where.push(eq(locations.canSend, p.canSend));
  if (p.canReceive !== undefined) where.push(eq(locations.canReceive, p.canReceive));
  if (p.search) where.push(sql`${locations.name} ILIKE ${`%${p.search}%`}`);

  return db
    .select({
      id: locations.id,
      name: locations.name,
      telephone: locations.telephone,
      canSend: locations.canSend,
      canReceive: locations.canReceive,
      usePickupQueue: locations.usePickupQueue,
      branchId: locations.branchId,
    })
    .from(locations)
    .where(where.length ? and(...where) : undefined)
    .orderBy(asc(locations.name), asc(locations.id));
}

export async function findLocationByNameRepo(
  branchId: string,
  name: string,
  executor: Executor = db,
) {
  const [row] = await executor
    .select({ id: locations.id, isDeleted: locations.isDeleted })
    .from(locations)
    .where(and(eq(locations.branchId, branchId), sql`lower(${locations.name}) = lower(${name})`))
    .limit(1);
  return row ?? null;
}

export async function createLocationRepo(
  values: typeof locations.$inferInsert,
  executor: Executor = db,
) {
  const [row] = await executor.insert(locations).values(values).returning({ id: locations.id });
  return row;
}

export async function updateLocationRepo(
  id: string,
  patch: Partial<typeof locations.$inferInsert>,
  executor: Executor = db,
) {
  const [row] = await executor
    .update(locations)
    .set(patch)
    .where(eq(locations.id, id))
    .returning({ id: locations.id });
  return row ?? null;
}

export async function softDeleteLocationRepo(id: string, executor: Executor = db) {
  const rows = await executor
    .update(locations)
    .set({ isDeleted: true })
    .where(eq(locations.id, id))
    .returning({ id: locations.id });
  return rows.length;
}
