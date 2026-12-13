import { db } from '@/db/config';
import {
  branches,
  chartOfAccounts,
  companies,
  companyModules,
  dailyCashConfirmations,
  expenseRequests,
  journalBatches,
  journalEntries,
  journalLines,
  parcels,
  payments,
  reconciliationBankSettlements,
  ReconciliationSettlementStatus,
  rolePermissions,
  users,
} from '@/db/schemas';
import {
  BranchType,
  CashConfirmationStatus,
  JournalSourceType,
  PaymentMethod,
} from '@/db/schemas/enums';
import { PermissionKeys } from '@/shared/permissions/constants';

const dayEnd = new Date('2026-10-22T23:59:59.999Z');

export async function seedAuditEvidence() {
  const grants = {
    auditor: [
      'head-office',
      'company',
      [
        PermissionKeys.CanViewAuditLedgerEvidence,
        PermissionKeys.CanViewAuditCashEvidence,
        PermissionKeys.CanViewAuditPaymentEvidence,
        PermissionKeys.CanViewAuditBankEvidence,
      ],
    ],
    'branch-auditor': ['accra', 'company', [PermissionKeys.CanViewAuditPaymentEvidence]],
    'logs-only': ['head-office', 'company', [PermissionKeys.CanListAuditLogs]],
    'disabled-company': [
      'foreign',
      'foreign-company',
      [PermissionKeys.CanViewAuditLedgerEvidence, PermissionKeys.CanViewAuditPaymentEvidence],
    ],
  } as const;
  const office = { companyId: 'company', createdBy: 'test' };
  await db.insert(companies).values([
    {
      id: 'company',
      name: 'Company',
      code: 'company',
      type: 'ERP',
      useAccounting: true,
      createdBy: 'test',
    },
    {
      id: 'foreign-company',
      name: 'Other',
      code: 'other',
      type: 'ERP',
      useAccounting: true,
      createdBy: 'test',
    },
  ]);
  await db.insert(companyModules).values([
    { companyId: 'foreign-company', moduleCode: 'accounting', isEnabled: false },
    { companyId: 'company', moduleCode: 'reconciliation', isEnabled: true },
  ]);
  await db.insert(branches).values([
    { ...office, id: 'head-office', name: 'Head Office', type: BranchType.HEADOFFICE },
    { ...office, id: 'accra', name: 'Accra' },
    { ...office, id: 'kumasi', name: 'Kumasi' },
    { ...office, id: 'foreign', companyId: 'foreign-company', name: 'Foreign' },
  ]);
  await db.insert(users).values(
    Object.entries(grants).map(([id, [branchId, companyId]]) => ({
      id,
      companyId,
      branchId,
      roleId: id,
      fullname: id === 'auditor' ? 'Ama Mensah' : 'Test User',
      email: `${id}@example.test`,
      telephone: '0240000000',
      createdBy: 'test',
    })),
  );
  await db
    .insert(rolePermissions)
    .values(
      Object.entries(grants).flatMap(([roleId, [, companyId, permissions]]) =>
        permissions.map((permission) => ({ roleId, companyId, permission })),
      ),
    );

  await db.insert(chartOfAccounts).values([
    { ...office, id: 'cash', code: '101', name: 'Cash' },
    { ...office, id: 'income', code: '401', name: 'Revenue' },
    {
      ...office,
      id: 'foreign-account',
      companyId: 'foreign-company',
      code: '102',
      name: 'Foreign Cash',
    },
  ]);
  await db.insert(expenseRequests).values({
    ...office,
    id: 'expense-1',
    branchId: 'accra',
    expenseCategoryId: 'transport',
    amountPsw: 500,
    purpose: 'Transport',
    referenceNo: 'EXP-101',
    recordedByUserId: 'auditor',
    requestedByUserId: 'auditor',
  });
  await db.insert(journalBatches).values([
    { ...office, id: 'posted', postedAt: new Date('2026-10-23T09:00:00Z') },
    { ...office, id: 'unposted' },
  ]);
  const journal = { companyId: 'company', batchId: 'posted', branchId: 'accra' };
  await db.insert(journalEntries).values([
    { ...journal, id: 'opening', entryDate: new Date('2026-10-21T23:59:59Z') },
    {
      ...journal,
      id: 'movement',
      entryDate: dayEnd,
      sourceType: JournalSourceType.EXPENSE,
      approvedByUserId: 'disabled-company',
      sourceId: 'expense-1',
    },
    { ...journal, id: 'next-day', entryDate: new Date('2026-10-23T00:00:00Z') },
    { ...journal, id: 'draft', batchId: 'unposted', entryDate: dayEnd },
  ]);
  const line = { companyId: 'company' };
  await db.insert(journalLines).values([
    { ...line, id: 'opening-debit', entryId: 'opening', accountId: 'cash', debitPsw: 100 },
    { ...line, id: 'opening-credit', entryId: 'opening', accountId: 'income', creditPsw: 100 },
    { ...line, id: 'movement-debit', entryId: 'movement', accountId: 'cash', debitPsw: 500 },
    { ...line, id: 'movement-credit', entryId: 'movement', accountId: 'income', creditPsw: 500 },
    { ...line, id: 'next-day-debit', entryId: 'next-day', accountId: 'cash', debitPsw: 900 },
    { ...line, id: 'draft-debit', entryId: 'draft', accountId: 'cash', debitPsw: 800 },
    {
      ...line,
      id: 'bad-reference',
      entryId: 'movement',
      accountId: 'foreign-account',
      debitPsw: 700,
    },
  ]);

  const cash = {
    companyId: 'company',
    branchId: 'accra',
    confirmationDate: dayEnd,
    status: CashConfirmationStatus.POSTED,
    journalEntryId: 'movement',
  };
  await db.insert(dailyCashConfirmations).values([
    { ...cash, id: 'balanced', expectedCashPsw: 100, countedCashPsw: 100 },
    {
      ...cash,
      id: 'offsetting',
      expectedCashPsw: 100,
      countedCashPsw: 90,
      expectedMtnPsw: 100,
      countedMtnPsw: 110,
    },
    { ...cash, id: 'pending', status: CashConfirmationStatus.DRAFT, journalEntryId: null },
  ]);
  await db.insert(parcels).values({
    ...office,
    id: 'parcel',
    bookingCode: 'B-1',
    trackingCode: 'T-1',
    bookingId: 'bk',
    sourceId: 'accra',
    destinationId: 'kumasi',
    senderId: 'sender',
    receiverId: 'receiver',
    parcelDetails: 'box',
    parcelContent: 'clothes',
    isDeleted: true,
  });
  const payment = {
    companyId: 'company',
    parcelId: 'parcel',
    branchId: 'accra',
    cashierUserId: 'auditor',
    grossAmountPsw: 120,
    netAmountPsw: 100,
    taxTotalPsw: 20,
    vatPsw: 20,
    getfundPsw: 0,
    nhilPsw: 0,
    covidPsw: 0,
    receivedAt: dayEnd,
  };
  await db.insert(payments).values([
    { ...payment, id: 'receipt', receiptNo: '=DANGEROUS()' },
    { ...payment, id: 'credit', method: PaymentMethod.CREDIT },
    {
      ...payment,
      id: 'void',
      voidedAt: new Date('2026-10-23T10:00:00Z'),
      voidedBy: 'auditor',
      voidReason: 'Duplicate',
    },
    { ...payment, id: 'other-branch', branchId: 'kumasi' },
    { ...payment, id: 'other-company', companyId: 'foreign-company', branchId: 'foreign' },
  ]);
  const settlement = {
    companyId: 'company',
    branchId: 'accra',
    settlementDate: dayEnd,
    submittedByUserId: 'auditor',
    status: ReconciliationSettlementStatus.APPROVED,
    expectedAmountPsw: 100,
    bankedAmountPsw: 100,
  };
  await db.insert(reconciliationBankSettlements).values([
    { ...settlement, id: 'confirmed-bank', settlementNo: 'BANK-1', bankReference: 'REF-1' },
    { ...settlement, id: 'no-reference', settlementNo: 'BANK-2' },
    {
      ...settlement,
      id: 'short-banked',
      settlementNo: 'BANK-3',
      bankReference: 'REF-3',
      bankedAmountPsw: 80,
      variancePsw: -20,
    },
  ]);
}
