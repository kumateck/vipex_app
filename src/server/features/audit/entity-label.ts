import { sql } from 'drizzle-orm';
import {
  auditLogs,
  branches,
  consignments,
  customers,
  employees,
  locations,
  parcels,
  parcelInternalTransfers,
  payments,
  reconciliationBankSettlements,
  roles,
  uploads,
  users,
  warehouses,
} from '@/db/schemas';

// The event's type selects one indexed, company-scoped lookup. Historical snapshots
// remain available in metadata even when the linked record has been removed.
const sources = [
  ['role', roles, roles.name],
  ['branch', branches, branches.name],
  ['location', locations, locations.name],
  ['warehouse', warehouses, warehouses.name],
  ['user', users, users.fullname],
  ['employee', employees, employees.displayName],
  ['customer', customers, customers.fullname],
  ['parcel', parcels, parcels.bookingCode],
  ['consignment', consignments, consignments.code],
  ['payment', payments, payments.receiptNo],
  ['parcel_internal_transfer', parcelInternalTransfers, parcelInternalTransfers.referenceNo],
  [
    'reconciliation_bank_settlement',
    reconciliationBankSettlements,
    reconciliationBankSettlements.settlementNo,
  ],
  ['upload', uploads, uploads.fileName],
] as const;

const cases = sources.map(
  ([type, table, label]) =>
    sql`when ${type} then (select ${label} from ${table}
    where ${table.id} = ${auditLogs.entityId} and ${table.companyId} = ${auditLogs.companyId})`,
);
export const auditEntityLabel = sql<string | null>`case ${auditLogs.entityType}
  ${sql.join(cases, sql` `)} end`;
