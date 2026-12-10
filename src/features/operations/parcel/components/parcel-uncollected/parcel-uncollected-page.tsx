import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { ServerDataTable, serverListProps } from '@/shared/datatable';
import { FilterBar, ListPage } from '@/shared/layout';
import type { ParcelSearchRow } from '../../api/parcel.api';
import { useUncollectedColumns } from './use-uncollected-columns';
import { useUncollectedList } from './use-uncollected-list';

const getRowId = (row: ParcelSearchRow) => row.id;

function FilterCheckbox(props: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <Checkbox
        id={props.id}
        checked={props.checked}
        onCheckedChange={(checked) => props.onChange(checked === true)}
      />
      <Label htmlFor={props.id} className="cursor-pointer">
        {props.label}
      </Label>
    </div>
  );
}

export function ParcelUncollectedPage() {
  const list = useUncollectedList();
  const { table } = list;
  const columns = useUncollectedColumns();
  const searching = Boolean(table.request.search);
  const listProps = serverListProps(
    table,
    list.listQuery,
    'Uncollected parcels could not be loaded.',
  );

  return (
    <ListPage
      title="Aged and Uncollected Parcels"
      description="Dedicated operations queue for parcels still uncollected and accruing storage."
    >
      <ServerDataTable
        label="Aged and uncollected parcels"
        tableId="parcel-uncollected"
        columns={columns}
        getRowId={getRowId}
        sorting={table.sorting}
        onSortingChange={table.onSortingChange}
        emptyTitle={
          searching ? 'No uncollected parcels match this search' : 'No uncollected parcels'
        }
        toolbar={
          <FilterBar
            filtersInDialog
            search={{
              value: table.search,
              onChange: table.setSearch,
              placeholder: 'Booking, receiver name, or phone',
              onSubmit: table.submitSearch,
            }}
            active={searching}
            onReset={() => table.setSearch('')}
          >
            <FilterCheckbox
              id="uncollected-aged-only"
              label="Aged only"
              checked={list.agedOnly}
              onChange={list.setAgedOnly}
            />
            <FilterCheckbox
              id="uncollected-storage-only"
              label="Storage accruing only"
              checked={list.storageAccruingOnly}
              onChange={list.setStorageAccruingOnly}
            />
          </FilterBar>
        }
        {...listProps}
      />
    </ListPage>
  );
}
