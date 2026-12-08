import { useParcelStatus } from '../../hooks';
import { ParcelStatusTable } from './parcel-status-table';
import { ParcelCallNotificationResendDialog, ParcelCallOutcomeDialog } from '../../dialogs';

export function ParcelStatusPage() {
  const { tableProps, single, resend } = useParcelStatus();
  return (
    <div className="w-full space-y-4 p-4">
      <ParcelStatusTable {...tableProps} />
      <ParcelCallOutcomeDialog {...single.dialogProps} />
      <ParcelCallNotificationResendDialog {...resend.dialogProps} />
    </div>
  );
}
