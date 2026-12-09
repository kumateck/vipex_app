import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@/components/datatable';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-picker';
import { Input } from '@/components/ui/input';
import { ViewParcelDetailsButton } from '@/features/operations/parcel-details';
import { formatDateTimeTZ } from '@/lib/date';
import type { CollectedAddressRow } from '../../api/parcel.api';
import { useAddressCollectionHistory } from './hooks/use-address-collection-history';

const emptyRows: CollectedAddressRow[] = [];

const columns: ColumnDef<CollectedAddressRow>[] = [
  { accessorKey: 'bookingCode', header: 'Booking' },
  { accessorKey: 'receiverName', header: 'Receiver' },
  { accessorKey: 'dropoffAddress', header: 'Delivery address' },
  {
    accessorKey: 'addressCollectedAt',
    header: 'Collected at',
    cell: ({ row }) => formatDateTimeTZ(row.original.addressCollectedAt),
  },
  {
    id: 'actions',
    header: 'Action',
    cell: ({ row }) => <ViewParcelDetailsButton parcelId={row.original.id} />,
  },
];

export function AddressCollectionHistory() {
  const history = useAddressCollectionHistory();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <form
          className="flex min-w-0 flex-1 basis-72 items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            history.onSearch();
          }}
        >
          <Input
            aria-label="Search collected addresses by tracking, booking, or receiver"
            value={history.searchInput}
            onChange={(event) => history.setSearchInput(event.target.value)}
            placeholder="Search by tracking, booking, receiver"
          />
          <Button type="submit">Search</Button>
        </form>
        <fieldset className="min-w-0">
          <legend className="mb-1 text-sm font-medium">Collection date</legend>
          <div className="flex items-center gap-2">
            <DatePicker
              date={history.date}
              onDateChange={history.onDateChange}
              placeholder="Any date"
              className="w-auto"
            />
            {history.date ? (
              <Button type="button" variant="ghost" onClick={() => history.onDateChange(undefined)}>
                Clear date
              </Button>
            ) : null}
          </div>
        </fieldset>
      </div>
      {history.isError ? (
        <p role="alert">Could not load collected addresses.</p>
      ) : (
        <DataTable
          mode="server"
          data={history.data ?? emptyRows}
          columns={columns}
          meta={history.meta}
          loading={history.isFetching}
          emptyMessage="No collected addresses found."
          showSearch={false}
          enableSorting={false}
          onRequestChange={history.onPageChange}
        />
      )}
    </div>
  );
}
