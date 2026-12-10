import { ListPage } from '@/shared/layout';
import { useParcelStatus } from '../../hooks';
import { ParcelCallOutcomeDialog } from './parcel-call-outcome-dialog';
import { ParcelBulkCallOutcomeDialog } from './parcel-bulk-call-outcome-dialog';
import { ParcelStatusTable } from './parcel-status-table';
import { ParcelCallNotificationResendDialog } from '../../dialogs';

export function ParcelStatusPage() {
  const { tableProps, single, bulk, resend } = useParcelStatus();
  return (
    <ListPage
      title="Parcel Status (Call Receivers)"
      description="Assigned parcels needing a call are shown by default. Include saved outcomes to resend their notifications."
    >
      <ParcelStatusTable {...tableProps} />
      <ParcelCallOutcomeDialog {...single.dialogProps} />
      <ParcelBulkCallOutcomeDialog {...bulk.dialogProps} />
      <ParcelCallNotificationResendDialog {...resend.dialogProps} />
    </ListPage>
  );
}
