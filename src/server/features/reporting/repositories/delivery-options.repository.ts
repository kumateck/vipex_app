import { and, asc, eq } from 'drizzle-orm';
import { db } from '@/db/config';
import { branches, users, CashierType, UserStatus, UserType } from '@/db/schemas';

export async function listDeliveryOptionsRepo(scope: {
  companyId: string;
  branchId: string | null;
}) {
  const people = (type: UserType.RIDER | UserType.CASHIER) =>
    db
      .select({ id: users.id, name: users.fullname, branchId: users.branchId })
      .from(users)
      .innerJoin(branches, eq(branches.id, users.branchId))
      .where(
        and(
          eq(users.companyId, scope.companyId),
          eq(branches.companyId, scope.companyId),
          eq(branches.isDeleted, false),
          scope.branchId ? eq(users.branchId, scope.branchId) : undefined,
          eq(users.status, UserStatus.ACTIVE),
          eq(users.userType, type),
          type === UserType.CASHIER ? eq(users.cashierType, CashierType.DELIVERY) : undefined,
        ),
      )
      .orderBy(asc(users.fullname), asc(users.id));

  const [destinations, riders, deliveryCashiers] = await Promise.all([
    db
      .select({ id: branches.id, name: branches.name })
      .from(branches)
      .where(
        and(
          eq(branches.companyId, scope.companyId),
          eq(branches.isDeleted, false),
          scope.branchId ? eq(branches.id, scope.branchId) : undefined,
        ),
      )
      .orderBy(asc(branches.name), asc(branches.id)),
    people(UserType.RIDER),
    people(UserType.CASHIER),
  ]);
  return { branches: destinations, riders, deliveryCashiers };
}
