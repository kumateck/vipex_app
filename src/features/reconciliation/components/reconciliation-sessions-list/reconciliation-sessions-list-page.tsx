import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PermissionGuard } from '@/components/permissions/permission-guard';
import { Button } from '@/components/ui/button';
import { formatDateTime } from '@/lib/dates';
import {
  ServerDataTable,
  serverListProps,
  StackedCell,
  type VxColumnDef,
} from '@/shared/datatable';
import { ListPage } from '@/shared/layout';
import { PermissionKeys } from '@/shared/permissions/constants';
import {
  useListReconciliationSessionsQuery,
  type ReconciliationSession,
} from '../../api/reconciliation.api';
import { useReconciliationListFilters } from '../../hooks/use-reconciliation-list-filters';
import {
  SESSION_STATUS,
  formatMoneyPsw,
  sessionVariancePsw,
} from '../../utils/reconciliation-format';
import { ReconciliationListToolbar } from '../reconciliation-shared/reconciliation-list-toolbar';
import { ReconciliationStatus } from '../reconciliation-shared/status-cell';

const getRowId = (row: ReconciliationSession) => row.id;

/** Daily cash reconciliation sessions (ERP list template): search, status and branch filters. */
export function ReconciliationSessionsListPage() {
  const list = useReconciliationListFilters();
  const result = useListReconciliationSessionsQuery(list.table.request);

  const columns = useMemo<VxColumnDef<ReconciliationSession>[]>(
    () => [
      {
        id: 'date',
        header: 'Date',
        cell: ({ row }) => formatDateTime(row.original.confirmationDate),
      },
      {
        // Cashier group: who counted, and at which branch.
        id: 'cashier',
        header: 'Cashier',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Name', value: row.original.cashierName, strong: true },
              { label: 'Branch', value: row.original.branchName },
            ]}
          />
        ),
      },
      {
        // Amounts group: expected, then actual, then the variance.
        id: 'expected',
        header: 'Amounts',
        cell: ({ row }) => (
          <StackedCell
            className="min-w-44"
            lines={[
              {
                label: 'Expected',
                value: (
                  <span className="tabular-nums">
                    {formatMoneyPsw(row.original.expectedCashPsw)}
                  </span>
                ),
              },
              {
                label: 'Counted',
                value: (
                  <span className="tabular-nums">
                    {formatMoneyPsw(row.original.countedCashPsw)}
                  </span>
                ),
              },
              {
                label: 'Variance',
                value: (
                  <span className="tabular-nums">
                    {formatMoneyPsw(sessionVariancePsw(row.original))}
                  </span>
                ),
                strong: true,
              },
            ]}
          />
        ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <ReconciliationStatus map={SESSION_STATUS} status={row.original.status} />
        ),
      },
    ],
    [],
  );

  return (
    <ListPage
      title="Reconciliation sessions"
      description="Daily cash counts per branch and cashier: expected against counted, and the variance."
      actions={
        <PermissionGuard permissionKey={PermissionKeys.CanCreateReconciliationSessions}>
          <Button asChild>
            <Link to="/reconciliation/sessions/new">Create session</Link>
          </Button>
        </PermissionGuard>
      }
    >
      <ServerDataTable
        label="Reconciliation sessions"
        tableId="reconciliation-sessions"
        columns={columns}
        getRowId={getRowId}
        columnToggle
        emptyTitle={list.filtered ? 'No sessions match these filters' : 'No sessions found'}
        toolbar={
          <ReconciliationListToolbar
            list={list}
            statusMap={SESSION_STATUS}
            searchPlaceholder="Search sessions"
          />
        }
        {...serverListProps(list.table, result, 'Reconciliation sessions could not be loaded.')}
      />
    </ListPage>
  );
}
