import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { formatDateTime } from '@/lib/dates';
import {
  ServerDataTable,
  serverListProps,
  StackedCell,
  type VxColumnDef,
} from '@/shared/datatable';
import { ConfirmDialog, FilterBar, ListPage } from '@/shared/layout';
import type { ReconciliationSession } from '../../api/reconciliation.api';
import { useSessionApprovals } from '../../hooks/use-session-approvals';
import { SESSION_STATUS, formatMoneyPsw } from '../../utils/reconciliation-format';
import { ReconciliationStatus } from '../reconciliation-shared/status-cell';

const getRowId = (row: ReconciliationSession) => row.id;

const COPY = {
  approve: {
    title: 'Approve this cash session?',
    body: 'The counted cash is accepted as confirmed. It can then be finalized.',
    confirm: 'Approve',
  },
  finalize: {
    title: 'Finalize and post this session?',
    body: 'This posts the daily cash confirmation to accounting.',
    confirm: 'Finalize',
  },
} as const;

/** Sessions waiting for approval (Draft → Confirmed) or finalizing (Confirmed → Posted). */
export function ReconciliationSessionsApprovalsPage() {
  const page = useSessionApprovals();
  const { busy, request } = page;

  const columns = useMemo<VxColumnDef<ReconciliationSession>[]>(
    () => [
      {
        id: 'date',
        header: 'Date',
        cell: ({ row }) => formatDateTime(row.original.confirmationDate),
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
      {
        id: 'actions',
        header: 'Actions',
        enableHiding: false,
        cell: ({ row }) => (
          <div className="flex justify-end">
            {row.original.status === 0 ? (
              <Button size="sm" disabled={busy} onClick={() => request('approve', row.original)}>
                Approve
              </Button>
            ) : row.original.status === 1 ? (
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => request('finalize', row.original)}
              >
                Finalize
              </Button>
            ) : (
              <span className="text-muted-foreground text-xs">No action</span>
            )}
          </div>
        ),
      },
    ],
    [busy, request],
  );

  const copy = page.pending ? COPY[page.pending.action] : null;
  const searching = page.table.search.trim() !== '';
  return (
    <ListPage
      title="Reconciliation session approvals"
      description="Approve counted cash sessions, then finalize them to post the daily cash confirmation."
    >
      <ServerDataTable
        label="Sessions pending approval"
        tableId="reconciliation-session-approvals"
        columns={columns}
        getRowId={getRowId}
        emptyTitle={
          searching ? 'No pending sessions match this search' : 'No sessions pending approval'
        }
        toolbar={
          <FilterBar
            search={{
              value: page.table.search,
              onChange: page.table.setSearch,
              placeholder: 'Search pending sessions',
            }}
            active={searching}
            onReset={() => page.table.setSearch('')}
          />
        }
        {...serverListProps(page.table, page.result, 'Pending sessions could not be loaded.')}
      />
      <ConfirmDialog
        open={Boolean(copy)}
        title={copy?.title ?? ''}
        description={
          page.pending ? (
            <>
              {page.pending.row.branchName ?? 'Branch'},{' '}
              {formatDateTime(page.pending.row.confirmationDate)}: counted{' '}
              {formatMoneyPsw(page.pending.row.countedCashPsw)} against expected{' '}
              {formatMoneyPsw(page.pending.row.expectedCashPsw)}. {copy?.body}
            </>
          ) : null
        }
        confirmLabel={copy?.confirm ?? ''}
        onCancel={page.cancel}
        onConfirm={() => void page.confirm()}
      />
    </ListPage>
  );
}
