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
import { useListBankSettlementsQuery, type BankSettlement } from '../../api/reconciliation.api';
import { useReconciliationListFilters } from '../../hooks/use-reconciliation-list-filters';
import { SETTLEMENT_STATUS, formatMoneyPsw } from '../../utils/reconciliation-format';
import { ReconciliationListToolbar } from '../reconciliation-shared/reconciliation-list-toolbar';
import { ReconciliationStatus } from '../reconciliation-shared/status-cell';

const getRowId = (row: BankSettlement) => row.id;

/** Bank settlements (ERP list template): cash banked per branch against the expected amount. */
export function ReconciliationBankSettlementsListPage() {
  const list = useReconciliationListFilters();
  const result = useListBankSettlementsQuery(list.table.request);

  const columns = useMemo<VxColumnDef<BankSettlement>[]>(
    () => [
      { accessorKey: 'settlementNo', header: 'Settlement no' },
      {
        id: 'date',
        header: 'Date',
        cell: ({ row }) => formatDateTime(row.original.settlementDate),
      },
      { id: 'branch', header: 'Branch', cell: ({ row }) => row.original.branchName ?? '-' },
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
                    {formatMoneyPsw(row.original.expectedAmountPsw)}
                  </span>
                ),
              },
              {
                label: 'Banked',
                value: (
                  <span className="tabular-nums">
                    {formatMoneyPsw(row.original.bankedAmountPsw)}
                  </span>
                ),
              },
              {
                label: 'Variance',
                value: (
                  <span className="tabular-nums">{formatMoneyPsw(row.original.variancePsw)}</span>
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
          <ReconciliationStatus map={SETTLEMENT_STATUS} status={row.original.status} />
        ),
      },
    ],
    [],
  );

  return (
    <ListPage
      title="Bank settlements"
      description="Cash banked per branch against the expected amount, waiting for or past approval."
      actions={
        <PermissionGuard permissionKey={PermissionKeys.CanCreateReconciliationBankSettlements}>
          <Button asChild>
            <Link to="/reconciliation/bank-settlements/new">Create settlement</Link>
          </Button>
        </PermissionGuard>
      }
    >
      <ServerDataTable
        label="Bank settlements"
        tableId="reconciliation-bank-settlements"
        columns={columns}
        getRowId={getRowId}
        columnToggle
        emptyTitle={
          list.filtered ? 'No settlements match these filters' : 'No bank settlements found'
        }
        toolbar={
          <ReconciliationListToolbar
            list={list}
            statusMap={SETTLEMENT_STATUS}
            searchPlaceholder="Search bank settlements"
          />
        }
        {...serverListProps(list.table, result, 'Bank settlements could not be loaded.')}
      />
    </ListPage>
  );
}
