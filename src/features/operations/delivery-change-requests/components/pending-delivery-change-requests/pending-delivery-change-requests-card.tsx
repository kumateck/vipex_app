import { ClientDataTable } from '@/shared/datatable';
import type { DeliveryChangeRequest } from '../../types';
import { usePendingDeliveryChangeColumns } from './use-pending-delivery-change-columns';

type Props = {
  requests: DeliveryChangeRequest[];
  isLoading: boolean;
  onReview: (request: DeliveryChangeRequest) => void;
};

const getRowId = (request: DeliveryChangeRequest) => request.deliveryId;

/** Pending rider address and fee changes (a tab on the address collection page). */
export function PendingDeliveryChangeRequestsCard({ requests, isLoading, onReview }: Props) {
  const columns = usePendingDeliveryChangeColumns(onReview);
  return (
    <section aria-label="Pending rider address and fee changes" className="space-y-3">
      <p className="text-muted-foreground text-sm">
        Riders' address and fee change requests. Approve one to update the active delivery before
        the rider confirms handover.
      </p>
      <ClientDataTable
        label="Pending rider address and fee changes"
        tableId="pending-delivery-change-requests"
        columns={columns}
        getRowId={getRowId}
        rows={requests}
        loading={isLoading}
        emptyTitle="No pending requests."
        initialPageSize={10}
      />
    </section>
  );
}
