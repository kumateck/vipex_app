import { and, asc, eq } from 'drizzle-orm';
import { db } from '@/db/config';
import { branches, locations } from '@/db/schemas';

export async function listDailyCashierSalesOptionsRepo(scope: {
  companyId: string;
  branchId: string | null;
}) {
  const activeBranches = and(
    eq(branches.companyId, scope.companyId),
    eq(branches.isDeleted, false),
    scope.branchId ? eq(branches.id, scope.branchId) : undefined,
  );
  const [branchRows, locationRows] = await Promise.all([
    db
      .select({ id: branches.id, name: branches.name })
      .from(branches)
      .where(activeBranches)
      .orderBy(asc(branches.name), asc(branches.id)),
    db
      .select({ id: locations.id, name: locations.name, branchId: locations.branchId })
      .from(locations)
      .innerJoin(branches, eq(branches.id, locations.branchId))
      .where(and(activeBranches, eq(locations.isDeleted, false)))
      .orderBy(asc(locations.name), asc(locations.id)),
  ]);
  return { branches: branchRows, locations: locationRows };
}
