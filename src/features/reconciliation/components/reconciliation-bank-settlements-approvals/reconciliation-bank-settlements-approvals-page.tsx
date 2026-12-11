import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { formatDateTime } from '@/lib/dates';
import {
  ServerDataTable,
  serverListProps,
  StackedCell,
  type VxColumnDef,
  RowActionsCell,
} from '@/shared/datatable';
import { ConfirmDialog, FilterBar, ListPage, ReasonDialog } from '@/shared/layout';
import type { BankSettlement } from '../../api/reconciliation.api';
import { useSettlementApprovals } from '../../hooks/use-settlement-approvals';
import { formatMoneyPsw } from '../../utils/reconciliation-format';

const getRowId = (row: BankSettlement) => row.id;

/** Bank settlements pending approval: approve after confirming, or reject with a reason. */
export function ReconciliationBankSettlementsApprovalsPage() {
  const page = useSettlementApprovals();
  const { busy, askApprove, askReject } = page;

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
        id: 'actions',
        header: 'Actions',
        enableHiding: false,
        cell: ({ row }) => (
          <RowActionsCell
            label="Settlement actions"
            disabled={busy}
            primary={
              <Button size="sm" disabled={busy} onClick={() => askApprove(row.original)}>
                Approve
              </Button>
            }
            actions={[
              { label: 'Reject', destructive: true, onSelect: () => askReject(row.original) },
            ]}
          />
        ),
      },
    ],
    [askApprove, askReject, busy],
  );

  const searching = page.table.search.trim() !== '';
  const target = page.toApprove;
  return (
    <ListPage
      title="Bank settlement approvals"
      description="Check each banked amount against the expected cash, then approve it or reject it with a reason."
    >
      <ServerDataTable
        label="Bank settlements pending approval"
        tableId="reconciliation-settlement-approvals"
        columns={columns}
        getRowId={getRowId}
        emptyTitle={
          searching
            ? 'No pending settlements match this search'
            : 'No bank settlements pending approval'
        }
        toolbar={
          <FilterBar
            search={{
              value: page.table.search,
              onChange: page.table.setSearch,
              placeholder: 'Search pending settlements',
            }}
            active={searching}
            onReset={() => page.table.setSearch('')}
          />
        }
        {...serverListProps(
          page.table,
          page.result,
          'Pending bank settlements could not be loaded.',
        )}
      />
      <ConfirmDialog
        open={Boolean(target)}
        title="Approve this bank settlement?"
        description={
          target ? (
            <>
              {target.settlementNo} ({target.branchName ?? 'Branch'}): banked{' '}
              {formatMoneyPsw(target.bankedAmountPsw)} against expected{' '}
              {formatMoneyPsw(target.expectedAmountPsw)}, variance{' '}
              {formatMoneyPsw(target.variancePsw)}.
            </>
          ) : null
        }
        confirmLabel="Approve"
        onCancel={() => askApprove(null)}
        onConfirm={() => void page.confirmApprove()}
      />
      <ReasonDialog
        open={Boolean(page.toReject)}
        onOpenChange={(open) => (open ? null : askReject(null))}
        title={`Reject ${page.toReject?.settlementNo ?? 'settlement'}?`}
        description="The branch sees this reason. A reason is required."
        confirmLabel="Reject settlement"
        onConfirm={page.confirmReject}
        pending={page.rejecting}
      />
    </ListPage>
  );
}
