import { useMemo, useState } from 'react';
import { ClientDataTable, StackedCell, tableDateTime, type VxColumnDef } from '@/shared/datatable';
import { FilterBar, ListPage } from '@/shared/layout';
import {
  useListFleetTripLoadAuditTrailQuery,
  useListFleetTripsQuery,
  type FleetTripLoadAuditEntry,
} from '../../api/fleet-transport.api';
import { FleetPicker, LIMIT_OPTIONS } from '../fleet-shared';

const getRowId = (row: FleetTripLoadAuditEntry) => row.id;
const TRIPS_QUERY = { pageSize: 200 };

const COLUMNS: VxColumnDef<FleetTripLoadAuditEntry>[] = [
  { accessorKey: 'action', header: 'Action', enableHiding: false },
  {
    id: 'recorded',
    accessorKey: 'createdAt',
    header: 'Recorded',
    cell: ({ row }) => (
      <StackedCell
        className="min-w-40"
        lines={[
          { label: 'At', value: tableDateTime(row.original.createdAt), strong: true },
          {
            label: 'By',
            value: row.original.actorUserName ?? row.original.actorUserId ?? 'system',
          },
        ]}
      />
    ),
  },
  { id: 'message', header: 'Message', cell: ({ row }) => row.original.message ?? '-' },
];

/** Load matching audit trail for one trip (ERP list template). Same request and limit as before. */
export function FleetDispatchLoadAuditPage() {
  const [tripId, setTripId] = useState('');
  const [limit, setLimit] = useState('200');
  const { data: trips } = useListFleetTripsQuery(TRIPS_QUERY);
  const query = useListFleetTripLoadAuditTrailQuery(
    { id: tripId, limit: Number(limit) },
    { skip: !tripId },
  );
  const tripOptions = useMemo(
    () =>
      (trips?.data ?? []).map((trip) => ({
        value: trip.id,
        label: `${trip.tripNo} - ${trip.vehiclePlateNumber ?? trip.vehicleId}`,
      })),
    [trips?.data],
  );

  return (
    <ListPage
      title="Load matching audit trail"
      description="Who matched, unmatched or changed loads on a trip, and when."
      back={{ to: '/fleet-transport/dispatch/load-matching', label: 'Load matching' }}
    >
      <ClientDataTable
        label="Load matching audit entries"
        tableId="fleet-load-audit"
        columns={COLUMNS}
        getRowId={getRowId}
        rows={tripId ? query.data : undefined}
        loading={query.isLoading}
        refreshing={query.isFetching && !query.isLoading}
        error={query.error ? 'Audit trail could not be loaded.' : null}
        onRetry={query.refetch}
        emptyTitle={
          tripId
            ? 'No load matching audit entries found for this trip'
            : 'Select a trip to see load audit events'
        }
        toolbar={
          <FilterBar>
            <FleetPicker
              label="Trip"
              placeholder="Select trip"
              value={tripId}
              onChange={setTripId}
              options={tripOptions}
            />
            <FleetPicker
              label="Limit"
              placeholder="Limit"
              value={limit}
              onChange={setLimit}
              options={LIMIT_OPTIONS}
              className="w-40"
            />
          </FilterBar>
        }
      />
    </ListPage>
  );
}
