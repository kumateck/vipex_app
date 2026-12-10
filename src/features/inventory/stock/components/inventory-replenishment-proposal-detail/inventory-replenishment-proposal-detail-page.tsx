import { useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { InventoryReplenishmentProposalStatus as Status } from '@/db/schemas/enums';
import { useGetReplenishmentProposalQuery } from '@/features/inventory/api';
import { ClientDataTable, StackedCell, type VxColumnDef } from '@/shared/datatable';
import { DetailPage, StatusBadge } from '@/shared/layout';
import { useProposalDecision } from '../../hooks/use-inventory-detail-actions';
import { REPLENISHMENT_STATUS, statusOf } from '../../utils/inventory-status-labels';

type Proposal = NonNullable<ReturnType<typeof useGetReplenishmentProposalQuery>['data']>;
type Line = Proposal['lines'][number];

const qty = (value: string | number) => <span className="tabular-nums">{value}</span>;
const LINE_COLUMNS: VxColumnDef<Line>[] = [
  {
    id: 'item',
    accessorFn: (row) => row.productName ?? '',
    header: 'Item',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Product', value: row.original.productName ?? '—', strong: true },
          { label: 'Location', value: row.original.locationName ?? '—' },
        ]}
      />
    ),
  },
  {
    id: 'quantity',
    header: 'Quantity',
    cell: ({ row }) => (
      <StackedCell
        className="min-w-32"
        lines={[
          { label: 'Current', value: qty(row.original.currentQuantity) },
          { label: 'Min', value: qty(row.original.minStockLevel) },
          { label: 'Suggested', value: qty(row.original.suggestedQuantity), strong: true },
        ]}
      />
    ),
  },
];

/** Replenishment proposal (ERP detail template). Submit, Approve and Reject unchanged. */
export function InventoryReplenishmentProposalDetailPage() {
  const { id = '' } = useParams<{ id: string }>();
  const query = useGetReplenishmentProposalQuery(id, { skip: !id });
  const { decide, deciding } = useProposalDecision(id);
  if (!id) return null;
  const proposal = query.data;
  const status = proposal ? statusOf(REPLENISHMENT_STATUS, proposal.status) : null;

  return (
    <DetailPage
      title={proposal?.proposalNo ? `Proposal ${proposal.proposalNo}` : 'Replenishment proposal'}
      back={{ to: '/inventory/replenishment-proposals', label: 'Replenishment proposals' }}
      status={status ? <StatusBadge tone={status.tone}>{status.label}</StatusBadge> : null}
      loading={query.isLoading}
      error={query.error}
      onRetry={() => void query.refetch()}
      actions={
        <>
          <Button
            variant="outline"
            disabled={deciding}
            onClick={() => void decide(Status.SUBMITTED)}
          >
            Submit
          </Button>
          <Button
            variant="outline"
            disabled={deciding}
            onClick={() => void decide(Status.REJECTED)}
          >
            Reject
          </Button>
          <Button disabled={deciding} onClick={() => void decide(Status.APPROVED)}>
            Approve
          </Button>
        </>
      }
      summary={[{ label: 'Lines', value: proposal?.lines?.length ?? 0 }]}
    >
      <ClientDataTable
        label="Proposal lines"
        columns={LINE_COLUMNS}
        getRowId={(line) => line.id}
        rows={proposal?.lines}
        emptyTitle="No proposal lines available"
      />
    </DetailPage>
  );
}
