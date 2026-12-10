import { memo } from 'react';
import { ClientDataTable } from '@/shared/datatable';
import {
  usePaymentRecordColumns,
  type PaymentRecord,
} from '../../hooks/use-payment-record-columns';

const getRowId = (row: PaymentRecord) => row.id;
const voidedRow = (row: PaymentRecord) =>
  row.voidedAt ? 'text-muted-foreground line-through' : undefined;

/** Every payment on the parcel; voided ones stay listed, struck through. */
export const PaymentRecordsTable = memo(function PaymentRecordsTable({
  payments,
  userNames,
}: {
  payments: PaymentRecord[];
  userNames: Record<string, string>;
}) {
  const columns = usePaymentRecordColumns(userNames);
  return (
    <ClientDataTable
      label="Payment records"
      tableId="parcel-details-payments"
      columns={columns}
      getRowId={getRowId}
      rows={payments}
      initialPageSize={50}
      rowClassName={voidedRow}
      emptyTitle="No payments recorded."
    />
  );
});
