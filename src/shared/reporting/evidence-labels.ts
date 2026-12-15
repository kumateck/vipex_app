import {
  AccountClass,
  CashConfirmationStatus,
  CashierType,
  ConsignmentReceivingStatus,
  DeliveryMode,
  JournalSourceType,
  ParcelHolderType,
  ParcelInternalTransferStatus,
  ParcelReconciliationActionType,
  ParcelReconciliationCaseStatus,
  ParcelReconciliationCaseType,
  Payer,
  PaymentComponent,
  PaymentMethod,
} from '@/db/schemas/enums';
import { parcelStatusLabel } from '@/shared/shipments/parcel-status-labels';

type Labels = Record<number, string>;
const status: Record<string, Labels> = {
  'cash-confirmations': CashConfirmationStatus,
  'bank-settlements': ['Pending', 'Approved', 'Rejected'],
  'internal-transfers': ParcelInternalTransferStatus,
  discrepancies: ['Open', 'Resolved'],
  'reconciliation-cases': ParcelReconciliationCaseStatus,
};
const fields: Record<string, Labels> = {
  accountClass: AccountClass,
  sourceType: JournalSourceType,
  receivingStatus: ConsignmentReceivingStatus,
  deliveryMode: DeliveryMode,
  holderType: ParcelHolderType,
  sourceHolderType: ParcelHolderType,
  destinationHolderType: ParcelHolderType,
  actionType: ParcelReconciliationActionType,
  caseType: ParcelReconciliationCaseType,
  payer: Payer,
  component: PaymentComponent,
  method: PaymentMethod,
  cashierType: CashierType,
};

function words(value: string) {
  if (value === 'MTN') return value;
  if (value === 'TOBEPAID') return 'To be paid';
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase().replaceAll('_', ' ');
}

/** Keep amounts and counts numeric. Only categorical fields use their staff-facing labels. */
export function evidenceLabel(report: string, key: string, value: number | string) {
  if (typeof value === 'string') return key === 'discrepancyType' ? words(value) : value;
  if (key === 'status' && report === 'parcel-lifecycle') return parcelStatusLabel(value);
  const labels = key === 'status' ? status[report] : fields[key];
  const label = labels?.[value];
  return label ? words(label) : value;
}
