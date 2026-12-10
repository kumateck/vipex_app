import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ClientDataTable, StackedCell, tableDateTime, type VxColumnDef } from '@/shared/datatable';
import { FilterBar, ListPage } from '@/shared/layout';
import {
  useListFleetDriverComplianceRecordsQuery,
  useListFleetDriverOptionsQuery,
  type FleetDriverComplianceRecord,
} from '../../api/fleet-transport.api';
import { FleetPicker } from '../fleet-shared';

const getRowId = (row: FleetDriverComplianceRecord) => row.id;
const NONE: FleetDriverComplianceRecord[] = [];

const COLUMNS: VxColumnDef<FleetDriverComplianceRecord>[] = [
  {
    id: 'document',
    accessorKey: 'documentNumber',
    header: 'Document',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Number', value: row.original.documentNumber, strong: true },
          { label: 'Issuer', value: row.original.issuer },
        ]}
      />
    ),
  },
  {
    id: 'validity',
    accessorKey: 'expiresAt',
    header: 'Validity',
    cell: ({ row }) => (
      <StackedCell
        className="min-w-44"
        lines={[
          { label: 'Issued', value: tableDateTime(row.original.issuedAt) },
          { label: 'Expires', value: tableDateTime(row.original.expiresAt), strong: true },
        ]}
      />
    ),
  },
  { id: 'note', header: 'Note', cell: ({ row }) => row.original.note ?? '-' },
];

/** Driver training records (ERP list template): pick a driver; training-type records only. */
export function FleetDriverTrainingRecordsPage() {
  const [employeeId, setEmployeeId] = useState('');
  const { data: drivers = [] } = useListFleetDriverOptionsQuery();
  const query = useListFleetDriverComplianceRecordsQuery({ employeeId }, { skip: !employeeId });
  const records = query.data ?? NONE;
  // Same filter as before: compliance type 1 is training.
  const trainingRecords = useMemo(
    () => records.filter((item) => item.complianceType === 1),
    [records],
  );
  const driverOptions = useMemo(
    () =>
      drivers.map((driver) => ({
        value: driver.id,
        label: `${driver.employeeNumber} - ${driver.displayName}`,
      })),
    [drivers],
  );

  return (
    <ListPage
      title="Driver training records"
      description="Training certificates per driver, with issue and expiry dates."
      actions={
        <Button asChild>
          <Link to="/fleet-transport/drivers/training/new">Add training record</Link>
        </Button>
      }
    >
      <ClientDataTable
        label="Driver training records"
        tableId="fleet-driver-training"
        columns={COLUMNS}
        getRowId={getRowId}
        rows={employeeId ? trainingRecords : undefined}
        loading={query.isLoading}
        refreshing={query.isFetching && !query.isLoading}
        error={query.error ? 'Training records could not be loaded.' : null}
        onRetry={query.refetch}
        emptyTitle={employeeId ? 'No training records found' : 'Select a driver to view records'}
        toolbar={
          <FilterBar>
            <FleetPicker
              label="Driver"
              placeholder="Select driver"
              value={employeeId}
              onChange={setEmployeeId}
              options={driverOptions}
            />
          </FilterBar>
        }
      />
    </ListPage>
  );
}
