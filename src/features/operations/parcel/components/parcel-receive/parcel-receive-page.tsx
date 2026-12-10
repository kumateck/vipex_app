import { ServerDataTable, serverListProps } from '@/shared/datatable';
import { FilterBar, ListPage } from '@/shared/layout';
import type { ParcelSearchRow } from '../../api/parcel.api';
import { ParcelReceiveScanner } from './parcel-receive-scanner';
import { useParcelReceiveColumns } from './use-parcel-receive-columns';
import { useParcelReceiveWorkflow } from './use-parcel-receive-workflow';

const getRowId = (row: ParcelSearchRow) => row.id;

export function ParcelReceivePage() {
  const workflow = useParcelReceiveWorkflow();
  const { manual } = workflow;
  const manualColumns = useParcelReceiveColumns(workflow);
  const listProps = serverListProps(manual, manual.result, 'Parcels could not be searched.');

  return (
    <ListPage
      title="Receive Parcels"
      description="Scan incoming parcels, or search by tracking code, booking code, sender/receiver name or telephone, then confirm receive."
      aboveTable={<ParcelReceiveScanner workflow={workflow} />}
    >
      <ServerDataTable
        label="Manual receive"
        tableId="parcel-receive-manual"
        columns={manualColumns}
        getRowId={getRowId}
        sorting={manual.sorting}
        onSortingChange={manual.onSortingChange}
        emptyTitle={
          manual.search
            ? 'No incoming in-transit parcels match this search'
            : 'Run a search to render matching incoming in-transit parcels.'
        }
        toolbar={
          <FilterBar
            search={{
              value: manual.searchInput,
              onChange: manual.setSearchInput,
              placeholder: 'Enter tracking, booking, sender/receiver name or phone',
              label: 'Manual receive search',
              onSubmit: manual.submit,
            }}
          />
        }
        {...listProps}
        loading={manual.search ? listProps.loading : false}
      />
    </ListPage>
  );
}
