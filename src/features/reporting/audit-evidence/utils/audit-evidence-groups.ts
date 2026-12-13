import type { AuditEvidenceReportKey } from '../types/audit-evidence.types';

/** Only explicitly listed fields can appear in the register or its printed copy. */
export interface AuditGroup {
  header: string;
  fields: Record<string, string>;
}

const parcel = { header: 'Parcel', fields: { bookingCode: 'Booking', trackingCode: 'Tracking' } };
const route = {
  header: 'Route',
  fields: { sourceBranchName: 'From', destinationBranchName: 'To' },
};
const account = {
  header: 'Account',
  fields: { accountName: '', accountCode: 'Code', accountClass: '' },
};
const status = { header: 'Status', fields: { status: '', hasException: 'Exception' } };
const branch = { header: 'Branch', fields: { branchName: '', locationName: '' } };
const amounts = (header: string, key: string): AuditGroup => ({
  header,
  fields: { [key + 'DebitPsw']: 'Debit', [key + 'CreditPsw']: 'Credit' },
});

export const auditGroups: Record<AuditEvidenceReportKey, AuditGroup[]> = {
  'parcel-lifecycle': [
    parcel,
    route,
    {
      header: 'Status',
      fields: {
        status: '',
        hasException: 'Exception',
        deleted: 'Deleted',
        deletedByName: 'By',
        deletedAt: '',
      },
    },
    { header: 'Booked', fields: { bookedByName: '', bookedAt: '' } },
    { header: 'Received', fields: { receivedByName: '', receivedAt: '' } },
    { header: 'Confirmed', fields: { confirmedByName: '', confirmedAt: '' } },
    { header: 'Delivery', fields: { deliveryMode: '', deliveredAt: '', riderName: 'Rider' } },
    {
      header: 'Custody',
      fields: {
        holderBranchName: '',
        holderType: '',
        holderLocationName: '',
        holderWarehouseName: '',
      },
    },
  ],
  'consignment-receiving': [
    { header: 'Manifest', fields: { manifestCode: '', manifestDate: '' } },
    route,
    parcel,
    { header: 'Receiving', fields: { receivingStatus: '', addedAt: 'Added', missing: 'Missing' } },
    { header: 'Arrival', fields: { arrivedByName: '', arrivedAt: '' } },
    { header: 'Closed', fields: { closedByName: '', closedAt: '' } },
    {
      header: 'Exceptions',
      fields: {
        hasException: 'Flagged',
        closedWithExceptions: 'At closure',
        closeExceptionReason: '',
      },
    },
  ],
  'internal-transfers': [
    { header: 'Transfer', fields: { referenceNo: '', branchName: '', status: '' } },
    parcel,
    {
      header: 'From',
      fields: { sourceHolderType: '', sourceLocationName: '', sourceWarehouseName: '' },
    },
    {
      header: 'To',
      fields: {
        destinationHolderType: '',
        destinationLocationName: '',
        destinationWarehouseName: '',
      },
    },
    { header: 'Transferred', fields: { transferredByName: '', transferredAt: '' } },
    { header: 'Acknowledged', fields: { acknowledgedByName: '', acknowledgedAt: '' } },
    { header: 'Cancelled', fields: { cancelledByName: '', cancelledAt: '', cancelReason: '' } },
  ],
  discrepancies: [
    parcel,
    { header: 'Manifest', fields: { manifestCode: '', branchName: '' } },
    { header: 'Discrepancy', fields: { discrepancyType: '', status: '' } },
    { header: 'Reported', fields: { reportedByName: '', reportedAt: '' } },
    { header: 'Resolved', fields: { resolvedByName: '', resolvedAt: '' } },
  ],
  'reconciliation-cases': [
    parcel,
    route,
    { header: 'Case', fields: { caseType: '', actionType: '', status: '' } },
    { header: 'Requested', fields: { requestedByName: '', requestedAt: '' } },
    { header: 'Approved', fields: { approvedByName: '', approvedAt: '' } },
    {
      header: 'Executed',
      fields: { executedByName: '', executedAt: '', effectiveAt: 'Effective' },
    },
    {
      header: 'Charge (GHS)',
      fields: { originalChargePsw: 'Original', proposedChargePsw: 'Proposed' },
    },
    {
      header: 'To pay (GHS)',
      fields: { originalPlannedToBePaidPsw: 'Original', proposedPlannedToBePaidPsw: 'Proposed' },
    },
    { header: 'Payments', fields: { cashierName: 'Cashier', voidedPaymentCount: 'Voided' } },
  ],
  'trial-balance': [
    account,
    amounts('Opening (GHS)', 'opening'),
    amounts('Period (GHS)', 'period'),
    amounts('Closing (GHS)', 'closing'),
  ],
  'journal-lines': [
    { header: 'Entry', fields: { sourceType: '', sourceReference: '', entryDate: '' } },
    branch,
    account,
    { header: 'Description', fields: { lineDescription: '', memo: '' } },
    { header: 'Amount (GHS)', fields: { debitPsw: 'Debit', creditPsw: 'Credit' } },
    {
      header: 'Approval',
      fields: { approvedByName: 'Approved', postedByName: 'Posted', postedAt: '' },
    },
  ],
  'cash-confirmations': [
    { header: 'Confirmation', fields: { confirmationDate: '', branchName: '', locationName: '' } },
    { header: 'Staff', fields: { cashierName: 'Cashier', accountantName: 'Accountant' } },
    ...['Cash', 'Mtn', 'Telecel', 'Airtel'].map((channel) => ({
      header: (channel === 'Mtn' ? 'MTN' : channel) + ' (GHS)',
      fields: {
        ['expected' + channel + 'Psw']: 'Expected',
        ['counted' + channel + 'Psw']: 'Counted',
      },
    })),
    { header: 'Variance (GHS)', fields: { shortagePsw: 'Shortage', overagePsw: 'Overage' } },
    status,
    {
      header: 'Posting',
      fields: { journalLinked: 'Journal linked', confirmedAt: 'Confirmed', postedAt: 'Posted' },
    },
  ],
  'bank-settlements': [
    { header: 'Settlement', fields: { settlementNo: '', settlementDate: '', branchName: '' } },
    { header: 'Bank reference', fields: { bankReference: '' } },
    {
      header: 'Amount (GHS)',
      fields: { expectedAmountPsw: 'Expected', bankedAmountPsw: 'Banked', variancePsw: 'Variance' },
    },
    status,
    { header: 'Submitted by', fields: { submittedByName: '' } },
    { header: 'Approved', fields: { approvedByName: '', approvedAt: '' } },
    { header: 'Rejected', fields: { rejectedByName: '', rejectedAt: '', rejectionReason: '' } },
  ],
  'parcel-payments': [
    { header: 'Receipt', fields: { receiptNo: '', receivedAt: '', branchName: '' } },
    { header: 'Parcel', fields: { bookingCode: 'Booking', parcelDeleted: 'Deleted' } },
    { header: 'Cashier', fields: { cashierName: '', cashierType: '' } },
    { header: 'Payment', fields: { payer: '', method: '', component: '' } },
    {
      header: 'Amount (GHS)',
      fields: { grossAmountPsw: 'Gross', netAmountPsw: 'Net', taxTotalPsw: 'Tax' },
    },
    {
      header: 'Taxes (GHS)',
      fields: { vatPsw: 'VAT', getfundPsw: 'GETFund', nhilPsw: 'NHIL', covidPsw: 'COVID' },
    },
    { header: 'Void', fields: { voidedByName: '', voidedAt: '', voidReason: '' } },
  ],
};
