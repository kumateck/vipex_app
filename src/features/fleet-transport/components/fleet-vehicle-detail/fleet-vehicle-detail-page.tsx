import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ClientDataTable, tableDateTime } from '@/shared/datatable';
import { DetailPage } from '@/shared/layout';
import type { FleetVehicleDocument } from '../../api/fleet-transport.api';
import { useFleetVehicleDetail } from '../../hooks/use-fleet-vehicle-detail';
import {
  expiryDueText,
  fuelTypeLabel,
  lifecycleStatusLabel,
  ownershipTypeLabel,
} from '../../utils/fleet-labels';
import { FleetFieldGrid, VEHICLE_DOCUMENT_COLUMNS } from '../fleet-shared';

const documentId = (row: FleetVehicleDocument) => row.id;
const withDue = (value: string | null) => `${tableDateTime(value)} (${expiryDueText(value)})`;

/** Vehicle profile with capacity, lease and expiry data, and its documents by expiry. */
export function FleetVehicleDetailPage() {
  const { vehicleId, vehicle: query, documents, timeline } = useFleetVehicleDetail();
  const vehicle = query.data;
  const notFound = !query.isLoading && !query.error && !vehicle;

  return (
    <DetailPage
      title={`Vehicle: ${vehicle?.plateNumber ?? vehicleId}`}
      back={{ to: '/fleet-transport/vehicles', label: 'Vehicles' }}
      loading={query.isLoading}
      error={query.error}
      onRetry={query.refetch}
      actions={
        <>
          <Button asChild variant="outline">
            <Link to={`/fleet-transport/vehicles/edit/${vehicleId}`}>Edit</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to={`/fleet-transport/vehicles/view/${vehicleId}/documents`}>Documents</Link>
          </Button>
          <Button asChild>
            <Link to={`/fleet-transport/vehicles/view/${vehicleId}/documents/new`}>
              Add document
            </Link>
          </Button>
        </>
      }
      summary={
        vehicle
          ? [
              { label: 'Plate number', value: vehicle.plateNumber },
              { label: 'Lifecycle', value: lifecycleStatusLabel(vehicle.lifecycleStatus) },
              { label: 'Insurance', value: expiryDueText(vehicle.insuranceExpiryAt) },
              { label: 'Roadworthy', value: expiryDueText(vehicle.roadworthyExpiryAt) },
            ]
          : undefined
      }
      tabs={
        vehicle
          ? [
              {
                value: 'details',
                label: 'Details',
                content: (
                  <FleetFieldGrid
                    fields={[
                      { label: 'Plate number', value: vehicle.plateNumber },
                      { label: 'Model', value: vehicle.model },
                      { label: 'Year', value: vehicle.year },
                      { label: 'VIN', value: vehicle.vin },
                      { label: 'Ownership', value: ownershipTypeLabel(vehicle.ownershipType) },
                      { label: 'Lessor', value: vehicle.lessorName },
                      {
                        label: 'Lease window',
                        value: `${tableDateTime(vehicle.leaseStartAt)} - ${tableDateTime(vehicle.leaseEndAt)}`,
                      },
                      {
                        label: 'Lifecycle status',
                        value: lifecycleStatusLabel(vehicle.lifecycleStatus),
                      },
                      { label: 'Fuel type', value: fuelTypeLabel(vehicle.fuelType) },
                      { label: 'Expected KM/L', value: vehicle.expectedKmPerLiter },
                      { label: 'Tank capacity (L)', value: vehicle.tankCapacityLiters },
                      { label: 'Payload (kg)', value: vehicle.payloadCapacityKg },
                      { label: 'Cargo (cbm)', value: vehicle.cargoCapacityCbm },
                      { label: 'Insurance', value: withDue(vehicle.insuranceExpiryAt) },
                      { label: 'Roadworthy', value: withDue(vehicle.roadworthyExpiryAt) },
                    ]}
                  />
                ),
              },
              {
                value: 'documents',
                label: 'Documents timeline',
                content: (
                  <ClientDataTable
                    label="Vehicle documents timeline"
                    tableId="fleet-vehicle-detail-documents"
                    columns={VEHICLE_DOCUMENT_COLUMNS}
                    getRowId={documentId}
                    rows={documents.isLoading ? undefined : timeline}
                    loading={documents.isLoading}
                    error={documents.error ? 'Documents could not be loaded.' : null}
                    onRetry={documents.refetch}
                    emptyTitle="No vehicle documents found"
                  />
                ),
              },
            ]
          : undefined
      }
    >
      {notFound ? <p className="text-muted-foreground text-sm">Vehicle not found.</p> : null}
    </DetailPage>
  );
}
