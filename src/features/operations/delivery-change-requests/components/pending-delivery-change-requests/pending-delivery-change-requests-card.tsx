import { ClientDataTable } from '@/shared/datatable';
import type { DeliveryChangeRequest } from '../../types';
import { usePendingDeliveryChangeColumns } from './use-pending-delivery-change-columns';

type Props = {
  requests: DeliveryChangeRequest[];
  isLoading: boolean;
  onReview: (request: DeliveryChangeRequest) => void;
};

const getRowId = (request: DeliveryChangeRequest) => request.deliveryId;

/** Pending rider address and fee changes, reviewed before the rider confirms handover. */
export function PendingDeliveryChangeRequestsCard({ requests, isLoading, onReview }: Props) {
  const columns = usePendingDeliveryChangeColumns(onReview);
  return (
    <section aria-labelledby="pending-delivery-changes-title" className="space-y-3">
      <div className="space-y-1">
        <h2 id="pending-delivery-changes-title" className="text-base font-semibold">
          Pending Rider Address and Fee Changes
        </h2>
        <p className="text-muted-foreground text-sm">
          Approve a request to update the active delivery before the rider confirms handover.
        </p>
      </div>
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
