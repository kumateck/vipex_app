import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  ServerDataTable,
  serverListProps,
  StackedCell,
  type VxColumnDef,
  RowActionsCell,
} from '@/shared/datatable';
import { FilterBar, ListPage, ReasonDialog, StatusBadge } from '@/shared/layout';
import { useDemandApprovals, type DemandApprovalTab } from '../../hooks/use-demand-approvals';
import { DEMAND_STATUS, statusOf } from '../../utils/procurement-status-labels';

type DemandRow = NonNullable<
  ReturnType<typeof useDemandApprovals>['result']['data']
>['data'][number];

const getRowId = (row: DemandRow) => row.id;

/** Demand approvals (ERP list template). Approve directly; Reject asks for a reason in a dialog. */
export function ProcurementDemandsApprovalsPage() {
  const page = useDemandApprovals();
  const [rejecting, setRejecting] = useState<DemandRow | null>(null);

  const { busy, approve } = page;
  const columns = useMemo<VxColumnDef<DemandRow>[]>(
    () => [
      { accessorKey: 'demandNo', header: 'Demand' },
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
        id: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const status = statusOf(DEMAND_STATUS, row.original.status);
          return <StatusBadge tone={status.tone}>{status.label}</StatusBadge>;
        },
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
      title="Demand approvals"
      description="Open and consolidated demands waiting for a decision."
      aboveTable={
        <Tabs value={page.tab} onValueChange={(value) => page.setTab(value as DemandApprovalTab)}>
          <TabsList>
            <TabsTrigger value="0">Open</TabsTrigger>
            <TabsTrigger value="1">Consolidated</TabsTrigger>
          </TabsList>
        </Tabs>
      }
    >
      <ServerDataTable
        label="Demand approvals"
        tableId="procurement-demand-approvals"
        columns={columns}
        getRowId={getRowId}
        columnToggle
        emptyTitle={
          page.table.search.trim()
            ? 'No demands match this search'
            : 'No demands waiting for approval'
        }
        toolbar={
          <FilterBar
            search={{
              value: page.table.search,
              onChange: page.table.setSearch,
              placeholder: 'Search demand, item or note',
            }}
            active={page.table.search.trim() !== ''}
            onReset={() => page.table.setSearch('')}
          />
        }
        {...serverListProps(page.table, page.result, 'Demands could not be loaded.')}
      />
      <ReasonDialog
        open={rejecting !== null}
        onOpenChange={(open) => !open && setRejecting(null)}
        title={`Reject demand ${rejecting?.demandNo ?? ''}`}
        description="A reason is required to reject."
        confirmLabel="Reject demand"
        pending={page.rejecting}
        onConfirm={(reason) =>
          rejecting ? page.reject(rejecting.id, reason) : Promise.resolve(true)
        }
      />
    </ListPage>
  );
}
