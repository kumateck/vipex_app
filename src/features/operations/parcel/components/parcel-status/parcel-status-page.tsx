import { ListPage } from '@/shared/layout';
import { useParcelStatus } from '../../hooks';
import { ParcelStatusTable } from './parcel-status-table';
import { ParcelCallNotificationResendDialog, ParcelCallOutcomeDialog } from '../../dialogs';

export function ParcelStatusPage() {
  const { tableProps, single, resend } = useParcelStatus();
  return (
    <ListPage
      title="Parcel Status (Call Receivers)"
      description="The queue shows assigned calls and follow-ups. Include saved outcomes to review closed calls."
    >
      <ParcelStatusTable {...tableProps} />
      <ParcelCallOutcomeDialog {...single.dialogProps} />
      <ParcelCallNotificationResendDialog {...resend.dialogProps} />
    </ListPage>
  );
}
