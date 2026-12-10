import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { InventoryApprovalStatus } from '@/db/schemas/enums';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ClientDataTable } from '@/shared/datatable';
import { FilterBar, ListPage } from '@/shared/layout';
import {
  ALL_STATUSES,
  useInventoryApprovalRequests,
} from '../../hooks/use-inventory-approval-requests';
import type { InventoryApprovalRequest } from '../../types/inventory-stock.types';
import { APPROVAL_STATUS } from '../../utils/inventory-status-labels';
import { useApprovalRequestColumns } from './use-approval-request-columns';

const getRowId = (row: InventoryApprovalRequest) => row.id;

/** Inventory approval requests (ERP list template). Filters, decisions and escalation are unchanged. */
export function InventoryApprovalRequestsPage() {
  const page = useInventoryApprovalRequests();
  const columns = useApprovalRequestColumns({
    isDeciding: page.isDeciding,
    onApprove: page.approve,
    onReject: page.reject,
  });

  return (
    <ListPage
      title="Inventory approval requests"
      description="Stock requests, transfers, adjustments and proposals waiting for a decision."
      actions={
        <>
          <Button asChild variant="outline">
            <Link to="/inventory/approval-policies">Approval policies</Link>
          </Button>
          <Button variant="outline" disabled={!page.canEscalate} onClick={page.escalateOverdue}>
            Escalate overdue
          </Button>
        </>
      }
    >
      <ClientDataTable
        label="Inventory approval requests"
        tableId="inventory-approval-requests"
        columns={columns}
        getRowId={getRowId}
        rows={page.search.rows}
        loading={page.query.isLoading}
        refreshing={page.query.isFetching && !page.query.isLoading}
        error={page.query.error ? 'Approval requests could not be loaded.' : null}
        onRetry={page.query.refetch}
        columnToggle
        emptyTitle={page.filtered ? 'No requests match these filters' : 'No approval requests'}
        toolbar={
          <FilterBar
            search={{
              value: page.search.search,
              onChange: page.search.setSearch,
              placeholder: 'Search requests',
            }}
            active={page.filtered}
            onReset={page.reset}
          >
            <Select value={page.status} onValueChange={page.setStatus}>
              <SelectTrigger aria-label="Status" className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_STATUSES}>All statuses</SelectItem>
                {Object.entries(APPROVAL_STATUS)
                  .filter(([value]) => value !== String(InventoryApprovalStatus.CANCELLED))
                  .map(([value, status]) => (
                    <SelectItem key={value} value={value}>
                      {status.label}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </FilterBar>
        }
      />
    </ListPage>
  );
}
