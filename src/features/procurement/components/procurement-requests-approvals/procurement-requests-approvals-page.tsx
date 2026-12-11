import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  ServerDataTable,
  serverListProps,
  type VxColumnDef,
  RowActionsCell,
} from '@/shared/datatable';
import { FilterBar, ListPage, ReasonDialog } from '@/shared/layout';
import { useRequestApprovals } from '../../hooks/use-request-approvals';

type RequestRow = NonNullable<
  ReturnType<typeof useRequestApprovals>['result']['data']
>['data'][number];

const getRowId = (row: RequestRow) => row.id;

/** Purchase request approvals (ERP list template). Approve directly; Reject asks for a reason. */
export function ProcurementRequestsApprovalsPage() {
  const page = useRequestApprovals();
  const [rejecting, setRejecting] = useState<RequestRow | null>(null);

  const { busy, approve } = page;
  const columns = useMemo<VxColumnDef<RequestRow>[]>(
    () => [
      { accessorKey: 'requestNo', header: 'Request no.' },
      { accessorKey: 'title', header: 'Title' },
      {
        id: 'amount',
        header: 'Amount',
        // Same value and formatting as before (amountPsw, locale number).
        cell: ({ row }) => (
          <span className="tabular-nums">{row.original.amountPsw.toLocaleString()}</span>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        enableHiding: false,
        cell: ({ row }) => (
          <RowActionsCell
            label="Approval actions"
            disabled={busy}
            primary={
              <Button size="sm" disabled={busy} onClick={() => void approve(row.original.id)}>
                Approve
              </Button>
            }
            actions={[
              { label: 'Reject', destructive: true, onSelect: () => setRejecting(row.original) },
            ]}
          />
        ),
      },
    ],
    [busy, approve],
  );

  return (
    <ListPage
      title="Purchase request approvals"
      description="Submitted purchase requests waiting for a decision."
    >
      <ServerDataTable
        label="Purchase request approvals"
        tableId="procurement-request-approvals"
        columns={columns}
        getRowId={getRowId}
        columnToggle
        emptyTitle={
          page.table.search.trim()
            ? 'No requests match this search'
            : 'No submitted requests pending approval'
        }
        toolbar={
          <FilterBar
            search={{
              value: page.table.search,
              onChange: page.table.setSearch,
              placeholder: 'Search pending requests',
            }}
            active={page.table.search.trim() !== ''}
            onReset={() => page.table.setSearch('')}
          />
        }
        {...serverListProps(page.table, page.result, 'Pending requests could not be loaded.')}
      />
      <ReasonDialog
        open={rejecting !== null}
        onOpenChange={(open) => !open && setRejecting(null)}
        title={`Reject request ${rejecting?.requestNo ?? ''}`}
        description="A reason is required to reject."
        confirmLabel="Reject request"
        pending={page.rejecting}
        onConfirm={(reason) =>
          rejecting ? page.reject(rejecting.id, reason) : Promise.resolve(true)
        }
      />
    </ListPage>
  );
}
