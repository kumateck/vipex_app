import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ServerDataTable } from '@/shared/datatable';
import { FilterBar, FilterSelect, ListPage } from '@/shared/layout';
import type { NotificationProvider } from '../../api/notification-hub.api';
import { useNotificationProvidersList } from '../../hooks/use-notification-providers-list';
import { ACTIVE_STATUS_OPTIONS, PROVIDER_CHANNEL_OPTIONS } from '../../utils/notification-status';
import { useProviderColumns } from './use-provider-columns';

const getRowId = (row: NotificationProvider) => row.id;

export function NotificationProvidersListPage() {
  const list = useNotificationProvidersList();
  const columns = useProviderColumns({
    busy: list.busy,
    onToggleActive: (id, isActive) => void list.onToggleActive(id, isActive),
    onSetDefault: (id) => void list.onSetDefault(id),
  });

  return (
    <ListPage
      title="Notification Providers"
      description="SMS, email and MoMo providers, and the default provider for each channel."
      actions={
        <Button asChild>
          <Link to="/notification-hub/providers/new">Add provider</Link>
        </Button>
      }
    >
      <ServerDataTable
        label="Notification providers"
        tableId="notification-providers"
        columns={columns}
        getRowId={getRowId}
        sorting={list.table.sorting}
        onSortingChange={list.table.onSortingChange}
        emptyTitle={list.filtered ? 'No providers match these filters' : 'No providers found'}
        toolbar={
          <FilterBar
            search={{
              value: list.table.search,
              onChange: list.table.setSearch,
              placeholder: 'Search provider',
            }}
            active={list.filtered}
            onReset={list.reset}
          >
            <FilterSelect
              label="Channel"
              allLabel="All channels"
              value={list.channel}
              onChange={list.setChannel}
              options={PROVIDER_CHANNEL_OPTIONS}
            />
            <FilterSelect
              label="Status"
              allLabel="All status"
              value={list.active}
              onChange={list.setActive}
              options={ACTIVE_STATUS_OPTIONS}
            />
          </FilterBar>
        }
        {...list.tableProps}
      />
    </ListPage>
  );
}
