import { ClientDataTable, type VxColumnDef } from '@/shared/datatable';
import { FilterBar } from '@/shared/layout';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import type { ParcelSearchRow } from '../../api/parcel.api';
import type { useInternalTransferCreate } from './use-internal-transfer-create';

type Search = ReturnType<typeof useInternalTransferCreate>['search'];

const getRowId = (row: ParcelSearchRow) => row.id;

/** Parcel search for the transfer: search on Enter / Search only, with the ageing filters. */
export function ParcelInternalTransfersSearchCard({
  search,
  columns,
}: {
  search: Search;
  columns: VxColumnDef<ParcelSearchRow>[];
}) {
  return (
    <ClientDataTable
      label="Search parcels for the transfer"
      tableId="parcel-internal-transfers-search"
      columns={columns}
      getRowId={getRowId}
      rows={search.rows}
      initialPageSize={10}
      pageSizes={[10, 20]}
      loading={search.isSearching}
      emptyTitle="Search parcels already assigned to this branch, then add them to the transfer list."
      toolbar={
        <FilterBar
          filtersInDialog
          search={{
            value: search.term,
            onChange: search.setTerm,
            placeholder: 'Booking code, receiver name, or phone',
            onSubmit: () => void search.submit(),
          }}
        >
          <div className="flex items-center gap-2">
            <Checkbox
              id="aged-only"
              checked={search.agedOnly}
              onCheckedChange={(value) => search.setAgedOnly(Boolean(value))}
            />
            <Label htmlFor="aged-only" className="cursor-pointer">
              Aged only (received 6+ months)
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="charge-only"
              checked={search.storageChargeAccruingOnly}
              onCheckedChange={(value) => search.setStorageChargeAccruingOnly(Boolean(value))}
            />
            <Label htmlFor="charge-only" className="cursor-pointer">
              Storage charge accruing
            </Label>
          </div>
        </FilterBar>
      }
    />
  );
}
