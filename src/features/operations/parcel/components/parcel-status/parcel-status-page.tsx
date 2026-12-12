import { ListPage } from '@/shared/layout';
import { useParcelStatus } from '../../hooks';
import { CallContactTabs } from './call-contact-tabs';
import { ParcelStatusTable } from './parcel-status-table';
import { ParcelCallNotificationResendDialog, ParcelCallOutcomeDialog } from '../../dialogs';

export function ParcelStatusPage() {
  const { tableProps, single, resend } = useParcelStatus();
  return (
    <ListPage
      title="Parcel Status (Call Receivers)"
      description="Uncontacted lists assigned parcels with no call result. Contacted lists called parcels that have not been delivered."
    >
      <CallContactTabs
        value={tableProps.contact}
        onChange={tableProps.onContactChange}
        disabled={tableProps.isSaving}
      />
      <ParcelStatusTable {...tableProps} />
      <ParcelCallOutcomeDialog {...single.dialogProps} />
      <ParcelCallNotificationResendDialog {...resend.dialogProps} />
    </ListPage>
  );
}
