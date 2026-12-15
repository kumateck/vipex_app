import { and, asc, eq, inArray, isNull, or, sql } from 'drizzle-orm';
import { db } from '@/db/config';
import { customers } from '@/db/schemas';
import { NON_INDIVIDUAL_CUSTOMER_TYPES } from '@/shared/customers/customer-types';
import type { DbExecutor } from '../customer-repositories/customer-profile.repository';

export const bookingPhone = {
  primary: sql<string | null>`coalesce(${customers.bookingTelephone}, ${customers.telephone})`,
  secondary: sql<string | null>`coalesce(${customers.bookingTelephone2}, ${customers.telephone2})`,
};

export function bookingPhoneMatch(phones: string[]) {
  return and(
    isNull(customers.bookingMergedIntoId),
    or(
      inArray(customers.bookingTelephone, phones),
      inArray(customers.bookingTelephone2, phones),
      and(
        isNull(customers.bookingTelephone),
        or(inArray(customers.telephone, phones), inArray(customers.telephone2, phones)),
      ),
    ),
  );
}

export function findBookingCustomersByPhone(
  companyId: string,
  phones: string[],
  nonIndividualOnly = false,
  executor: DbExecutor = db,
) {
  if (!phones.length) return Promise.resolve([]);
  return executor
    .select({
      id: customers.id,
      fullname: customers.fullname,
      telephone: bookingPhone.primary,
      telephone2: bookingPhone.secondary,
      customerType: customers.customerType,
      hasBookingMerge: sql<boolean>`${customers.bookingTelephone} is not null`,
    })
    .from(customers)
    .where(
      and(
        eq(customers.companyId, companyId),
        eq(customers.isDeleted, false),
        bookingPhoneMatch(phones),
        nonIndividualOnly
          ? inArray(customers.customerType, NON_INDIVIDUAL_CUSTOMER_TYPES)
          : undefined,
      ),
    )
    .orderBy(asc(customers.fullname), asc(customers.id))
    .limit(10);
}

export async function resolveBookingCustomerId(
  companyId: string,
  id: string,
  executor: DbExecutor = db,
) {
  const [row] = await executor
    .select({ target: customers.bookingMergedIntoId })
    .from(customers)
    .where(and(eq(customers.companyId, companyId), eq(customers.id, id)))
    .limit(1);
  return row?.target ?? id;
}
