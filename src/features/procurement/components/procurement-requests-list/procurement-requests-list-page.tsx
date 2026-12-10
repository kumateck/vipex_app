import { Link } from 'react-router-dom';
import { PermissionGuard } from '@/components/permissions/permission-guard';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';
import {
  ServerDataTable,
  serverListProps,
  StackedCell,
  type VxColumnDef,
} from '@/shared/datatable';
import {
  ALL,
  FilterBar,
  FilterSelect,
  ListPage,
  StatusBadge,
  statusOptions,
} from '@/shared/layout';
import { PermissionKeys } from '@/shared/permissions/constants';
import { usePurchaseRequestsList } from '../../hooks/use-purchase-requests-list';
import {
  PURCHASE_REQUEST_STATUS,
  purchaseRequestStatus,
} from '../../utils/procurement-status-labels';

type RequestRow = NonNullable<
  ReturnType<typeof usePurchaseRequestsList>['result']['data']
>['data'][number];

const getRowId = (row: RequestRow) => row.id;

const COLUMNS: VxColumnDef<RequestRow>[] = [
  { accessorKey: 'requestNo', header: 'Request no.' },
  {
    // Request group (title, supplier, requested by): sorts by title, as before.
    accessorKey: 'title',
    header: 'Request',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Title', value: row.original.title, strong: true },
          { label: 'Supplier', value: row.original.supplierName },
          { label: 'Requested by', value: row.original.requestedByName },
        ]}
      />
    ),
  },
  {
    id: 'amount',
    header: 'Amount',
    // Same value and formatting as before (amountPsw, locale number).
    cell: ({ row }) => (
      <span className="tabular-nums">{row.original.amountPsw.toLocaleString()}</span>
    ),
  },
  {
    id: 'status',
    header: 'Status',
    cell: ({ row }) => {
      const status = purchaseRequestStatus(row.original.status);
      return <StatusBadge tone={status.tone}>{status.label}</StatusBadge>;
    },
  },
];

const READ_LINKS = [
  { to: '/procurement/demands', label: 'Demands' },
  { to: '/procurement/supplier-quotes', label: 'Supplier quotes' },
  { to: '/procurement/purchase-orders', label: 'Purchase orders' },
  { to: '/procurement/goods-receipts', label: 'Goods receipts' },
];

/** Purchase requests (ERP list template). Same filters, links and permissions as before. */
export function ProcurementRequestsListPage() {
  const page = usePurchaseRequestsList();
  const { table } = page;

  return (
    <ListPage
      title="Purchase requests"
      description="Requests to buy, from draft to approval."
      actions={
        <>
          <PermissionGuard permissionKey={PermissionKeys.CanReadProcurement}>
            {READ_LINKS.map((link) => (
              <Button key={link.to} asChild variant="outline">
                <Link to={link.to}>{link.label}</Link>
              </Button>
            ))}
          </PermissionGuard>
          <PermissionGuard permissionKey={PermissionKeys.CanApproveProcurementPurchaseRequests}>
            <Button asChild variant="outline">
              <Link to="/procurement/purchase-requests/approvals">Approvals</Link>
            </Button>
          </PermissionGuard>
          <PermissionGuard permissionKey={PermissionKeys.CanCreateProcurementPurchaseRequests}>
            <Button asChild>
              <Link to="/procurement/purchase-requests/new">Create request</Link>
            </Button>
          </PermissionGuard>
        </>
      }
    >
      <ServerDataTable
        label="Purchase requests"
        tableId="procurement-purchase-requests"
        columns={COLUMNS}
        getRowId={getRowId}
        columnToggle
        emptyTitle={page.filtered ? 'No requests match these filters' : 'No purchase requests yet'}
        toolbar={
          <FilterBar
            search={{
              value: table.search,
              onChange: table.setSearch,
              placeholder: 'Search request no/title',
            }}
            active={page.filtered}
            onReset={page.resetFilters}
          >
            <FilterSelect
              label="Status"
              allLabel="All status"
              value={page.status}
              onChange={page.setStatus}
              options={statusOptions(PURCHASE_REQUEST_STATUS)}
            />
            <Select value={page.supplierId} onValueChange={page.setSupplierId}>
              <SelectTrigger aria-label="Supplier" className="w-48">
                <SelectValue placeholder="All suppliers" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All suppliers</SelectItem>
                {page.suppliers.map((supplier) => (
                  <SelectItem key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterBar>
        }
        {...serverListProps(table, page.result, 'Purchase requests could not be loaded.')}
      />
    </ListPage>
  );
}
