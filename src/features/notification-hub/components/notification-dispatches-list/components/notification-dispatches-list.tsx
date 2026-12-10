import { ServerDataTable } from '@/shared/datatable';
import { FilterBar, FilterSelect, ListPage } from '@/shared/layout';
import type { NotificationDispatch } from '../../../api/notification-hub.api';
import { CHANNEL_OPTIONS } from '../../../utils/notification-status';
import { NotificationDispatchDetailsDialog } from '../dialogs/notification-dispatch-details-dialog';
import { useNotificationDispatchColumns } from '../hooks/use-notification-dispatch-columns';
import { useNotificationDispatchesList } from '../hooks/use-notification-dispatches-list';

const getRowId = (row: NotificationDispatch) => row.id;
const STATUS_OPTIONS = [
  { value: 'sent', label: 'Sent' },
  { value: 'failed', label: 'Failed' },
  { value: 'pending', label: 'Pending' },
];

export function NotificationDispatchesList() {
  const dispatches = useNotificationDispatchesList();
  const columns = useNotificationDispatchColumns({
    isRetrying: dispatches.isRetrying,
    onView: dispatches.onView,
    onRetry: (id) => void dispatches.onRetry(id),
  });

  return (
    <ListPage
      title="Notification Delivery Logs"
      description="Filter by SMS and Sent to review every submitted SMS and its complete message."
    >
      <ServerDataTable
        label="Notification delivery logs"
        tableId="notification-dispatches"
        columns={columns}
        getRowId={getRowId}
        sorting={dispatches.table.sorting}
        onSortingChange={dispatches.table.onSortingChange}
        emptyTitle={
          dispatches.filtered ? 'No dispatches match these filters' : 'No dispatches found'
        }
        toolbar={
          <FilterBar
            search={{
              value: dispatches.table.search,
              onChange: dispatches.table.setSearch,
              placeholder: 'Search recipient or message',
            }}
            active={dispatches.filtered}
            onReset={dispatches.reset}
          >
            <FilterSelect
              label="Channel"
              allLabel="All channels"
              value={dispatches.channel}
              onChange={dispatches.setChannel}
              options={CHANNEL_OPTIONS}
            />
            <FilterSelect
              label="Status"
              allLabel="All status"
              value={dispatches.status}
              onChange={dispatches.setStatus}
              options={STATUS_OPTIONS}
            />
          </FilterBar>
        }
        {...dispatches.tableProps}
      />
      <NotificationDispatchDetailsDialog
        dispatch={dispatches.selectedDispatch}
        onClose={dispatches.onCloseDetails}
      />
    </ListPage>
  );
}
