import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  ServerDataTable,
  serverListProps,
  StackedCell,
  type VxColumnDef,
} from '@/shared/datatable';
import { FilterBar, FilterSelect, ListPage, StatusBadge, statusOptions } from '@/shared/layout';
import { useProcurementDemandsList } from '../../hooks/use-procurement-demands-list';
import {
  DEMAND_CONVERTIBLE_STATUS,
  DEMAND_LIST_STATUS,
  DEMAND_SOURCE_MODULES,
  DEMAND_URGENCY,
  statusOf,
} from '../../utils/procurement-status-labels';
import { DemandsBulkActions } from './demands-bulk-actions';

type DemandRow = NonNullable<
  ReturnType<typeof useProcurementDemandsList>['result']['data']
>['data'][number];

const getRowId = (row: DemandRow) => row.id;
const isSelectable = (row: DemandRow) => row.status === DEMAND_CONVERTIBLE_STATUS;

const COLUMNS: VxColumnDef<DemandRow>[] = [
  { accessorKey: 'demandNo', header: 'Demand no.' },
  {
    id: 'item',
    header: 'Item',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Name', value: row.original.itemName, strong: true },
          { label: 'Code', value: row.original.itemCode },
          {
            label: 'Quantity',
            value: (
              <span className="tabular-nums">
                {row.original.quantity} {row.original.unit}
              </span>
            ),
          },
        ]}
      />
    ),
  },
  {
    id: 'estimatedTotal',
    header: 'Estimated total',
    // Same value and formatting as before (estimatedTotalPsw, locale number).
    cell: ({ row }) => (
      <span className="tabular-nums">{row.original.estimatedTotalPsw.toLocaleString()}</span>
    ),
  },
  {
    id: 'urgency',
    header: 'Urgency',
    cell: ({ row }) => {
      const urgency = statusOf(DEMAND_URGENCY, row.original.urgency);
      return <StatusBadge tone={urgency.tone}>{urgency.label}</StatusBadge>;
    },
  },
  {
    id: 'status',
    header: 'Status',
    cell: ({ row }) => {
      const status = statusOf(DEMAND_LIST_STATUS, row.original.status);
      return <StatusBadge tone={status.tone}>{status.label}</StatusBadge>;
    },
  },
  { accessorKey: 'sourceModule', header: 'Source' },
];

const LINKS = [
  { to: '/procurement/demands/approvals', label: 'Demand approvals' },
  { to: '/procurement/demands/consolidations', label: 'Consolidations' },
  { to: '/procurement/fleet-policies', label: 'Fleet policy rules' },
  { to: '/procurement/demands/fleet-low-stock', label: 'Fleet low-stock intake' },
  { to: '/procurement/demands/inventory-low-stock', label: 'Inventory low-stock intake' },
];

/**
 * Procurement demands (ERP list template). Select open demands (across pages) and convert them to
 * purchase requests from the bulk bar; filters and the conversion call are unchanged.
 */
export function ProcurementDemandsListPage() {
  const page = useProcurementDemandsList();
  const { table } = page;

  return (
    <ListPage
      title="Procurement demands"
      description="Item demands raised by fleet, inventory and operations. Convert open demands to purchase requests."
      actions={
        <>
          {LINKS.map((link) => (
            <Button key={link.to} asChild variant="outline">
              <Link to={link.to}>{link.label}</Link>
            </Button>
          ))}
          <Button asChild>
            <Link to="/procurement/demands/new">Create demand</Link>
          </Button>
        </>
      }
    >
      <ServerDataTable
        label="Procurement demands"
        tableId="procurement-demands"
        columns={COLUMNS}
        getRowId={getRowId}
        columnToggle
        selection={{ selected: page.selected, onChange: page.setSelected, isSelectable }}
        emptyTitle={page.filtered ? 'No demands match these filters' : 'No demands yet'}
        toolbar={
          <FilterBar
            search={{
              value: table.search,
              onChange: table.setSearch,
              placeholder: 'Search demand no/item',
            }}
            active={page.filtered}
            onReset={page.resetFilters}
          >
            <FilterSelect
              label="Status"
              allLabel="All status"
              value={page.status}
              onChange={page.setStatus}
              options={statusOptions(DEMAND_LIST_STATUS)}
            />
            <FilterSelect
              label="Source module"
              allLabel="All modules"
              value={page.sourceModule}
              onChange={page.setSourceModule}
              options={DEMAND_SOURCE_MODULES}
            />
          </FilterBar>
        }
        bulkActions={
          <DemandsBulkActions
            count={page.selected.size}
            suppliers={page.suppliers}
            supplierId={page.supplierId}
            onSupplierChange={page.setSupplierId}
            onConvert={() => void page.convertSelected()}
            onClear={() => page.setSelected(new Set())}
            converting={page.converting}
          />
        }
        {...serverListProps(table, page.result, 'Demands could not be loaded.')}
      />
    </ListPage>
  );
}
