import { Link, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ClientDataTable } from '@/shared/datatable';
import { ListPage } from '@/shared/layout';
import {
  useGetFleetVehicleQuery,
  useListFleetVehicleDocumentsQuery,
  type FleetVehicleDocument,
} from '../../api/fleet-transport.api';
import { VEHICLE_DOCUMENT_COLUMNS } from '../fleet-shared';

const getRowId = (row: FleetVehicleDocument) => row.id;

/** Documents for one vehicle (ERP list template). */
export function FleetVehicleDocumentsListPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { data: vehicle } = useGetFleetVehicleQuery(id, { skip: !id });
  const query = useListFleetVehicleDocumentsQuery({ vehicleId: id }, { skip: !id });

  return (
    <ListPage
      title={`Vehicle documents: ${vehicle?.plateNumber ?? id}`}
      description="Insurance, roadworthy and other documents with their expiry dates."
      back={{ to: `/fleet-transport/vehicles/view/${id}`, label: 'Vehicle' }}
      actions={
        <Button asChild>
          <Link to={`/fleet-transport/vehicles/view/${id}/documents/new`}>Add document</Link>
        </Button>
      }
    >
      <ClientDataTable
        label="Vehicle documents"
        tableId="fleet-vehicle-documents"
        columns={VEHICLE_DOCUMENT_COLUMNS}
        getRowId={getRowId}
        rows={query.data}
        loading={query.isLoading}
        refreshing={query.isFetching && !query.isLoading}
        error={query.error ? 'Documents could not be loaded.' : null}
        onRetry={query.refetch}
        emptyTitle="No documents found"
      />
    </ListPage>
  );
}
