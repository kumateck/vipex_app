import { ServerDataTable } from '@/shared/datatable';
import { FilterBar, ListPage, ReasonDialog } from '@/shared/layout';
import type { NotificationCampaign } from '../../api/notification-hub.api';
import { useNotificationCampaignApprovals } from '../../hooks/use-notification-campaign-approvals';
import { useCampaignApprovalColumns } from './use-campaign-approval-columns';

const getRowId = (row: NotificationCampaign) => row.id;

export function NotificationCampaignsApprovalsPage() {
  const list = useNotificationCampaignApprovals();
  const columns = useCampaignApprovalColumns({
    busy: list.busy,
    onApprove: (id) => void list.onApprove(id),
    onReject: list.setRejecting,
  });

  return (
    <ListPage
      title="Campaign Approvals"
      description="Approve or reject submitted notification campaigns."
    >
      <ServerDataTable
        label="Campaign approvals"
        tableId="notification-campaign-approvals"
        columns={columns}
        getRowId={getRowId}
        sorting={list.table.sorting}
        onSortingChange={list.table.onSortingChange}
        emptyTitle="No campaigns pending approval"
        toolbar={
          <FilterBar
            search={{
              value: list.table.search,
              onChange: list.table.setSearch,
              placeholder: 'Search submitted campaigns',
            }}
            active={list.table.search.trim() !== ''}
            onReset={() => list.table.setSearch('')}
          />
        }
        {...list.tableProps}
      />
      <ReasonDialog
        open={list.rejecting !== null}
        onOpenChange={(open) => {
          if (!open) list.setRejecting(null);
        }}
        title="Reject campaign"
        description={
          list.rejecting ? `Add a rejection note for ${list.rejecting.name}.` : undefined
        }
        confirmLabel="Reject campaign"
        onConfirm={list.onReject}
        pending={list.isRejecting}
      />
    </ListPage>
  );
}
