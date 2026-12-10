import { ClientDataTable } from '@/shared/datatable';
import { ListPage } from '@/shared/layout';
import { useAuthStore } from '@/stores/auth-store';
import {
  type IncomingConsignmentRow,
  useListIncomingConsignmentsQuery,
} from '../../api/parcel.api';
import { useIncomingConsignmentColumns } from './use-incoming-consignment-columns';

const getRowId = (row: IncomingConsignmentRow) => row.id;

/** Branch receiving manifest: consignments dispatched to this branch, with arrival counts. */
export function IncomingConsignmentsPage() {
  const user = useAuthStore((state) => state.user);
  const companyId = user?.company?.id ?? null;
  const branchId = user?.branch?.id ?? null;

  const { data, isLoading, isFetching, error, refetch } = useListIncomingConsignmentsQuery(
    { companyId, destinationId: branchId },
    { skip: !companyId || !branchId },
  );
  const columns = useIncomingConsignmentColumns();

  return (
    <ListPage
      title="Branch Receiving Manifest"
      description="Consignments dispatched to your branch, with live arrival counts. Open a consignment to scan parcels against its checklist and close it once received."
    >
      <ClientDataTable
        label="Incoming consignments"
        tableId="incoming-consignments"
        columns={columns}
        getRowId={getRowId}
        rows={data}
        initialPageSize={10}
        loading={isLoading}
        refreshing={isFetching && !isLoading}
        error={error ? 'Incoming consignments could not be loaded.' : null}
        onRetry={() => void refetch()}
        emptyTitle="No consignments are on the way to this branch"
      />
    </ListPage>
  );
}
