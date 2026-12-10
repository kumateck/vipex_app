import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ServerDataTable } from '@/shared/datatable';
import { FilterBar, FilterSelect, ListPage } from '@/shared/layout';
import type { NotificationCampaign } from '../../api/notification-hub.api';
import { useNotificationCampaignsList } from '../../hooks/use-notification-campaigns-list';
import { CAMPAIGN_STATUS_OPTIONS, CHANNEL_OPTIONS } from '../../utils/notification-status';
import { useCampaignColumns } from './use-campaign-columns';

const getRowId = (row: NotificationCampaign) => row.id;

export function NotificationCampaignsListPage() {
  const list = useNotificationCampaignsList();
  const columns = useCampaignColumns({
    busy: list.busy,
    onSubmit: (id) => void list.onSubmitCampaign(id),
    onSend: (id) => void list.onSendCampaign(id),
  });

  return (
    <ListPage
      title="Notification Campaigns"
      description="Draft, submit and send SMS and email campaigns."
      actions={
        <Button asChild>
          <Link to="/notification-hub/campaigns/new">Create campaign</Link>
        </Button>
      }
    >
      <ServerDataTable
        label="Notification campaigns"
        tableId="notification-campaigns"
        columns={columns}
        getRowId={getRowId}
        sorting={list.table.sorting}
        onSortingChange={list.table.onSortingChange}
        emptyTitle={list.filtered ? 'No campaigns match these filters' : 'No campaigns found'}
        toolbar={
          <FilterBar
            search={{
              value: list.table.search,
              onChange: list.table.setSearch,
              placeholder: 'Search campaign',
            }}
            active={list.filtered}
            onReset={list.reset}
          >
            <FilterSelect
              label="Channel"
              allLabel="All channels"
              value={list.channel}
              onChange={list.setChannel}
              options={CHANNEL_OPTIONS}
            />
            <FilterSelect
              label="Status"
              allLabel="All status"
              value={list.status}
              onChange={list.setStatus}
              options={CAMPAIGN_STATUS_OPTIONS}
            />
          </FilterBar>
        }
        {...list.tableProps}
      />
    </ListPage>
  );
}
