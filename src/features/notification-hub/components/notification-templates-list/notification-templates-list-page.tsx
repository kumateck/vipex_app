import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ServerDataTable } from '@/shared/datatable';
import { FilterBar, FilterSelect, ListPage } from '@/shared/layout';
import type { NotificationTemplate } from '../../api/notification-hub.api';
import { useNotificationTemplatesList } from '../../hooks/use-notification-templates-list';
import { ACTIVE_STATUS_OPTIONS, CHANNEL_OPTIONS } from '../../utils/notification-status';
import { useTemplateColumns } from './use-template-columns';

const getRowId = (row: NotificationTemplate) => row.id;

export function NotificationTemplatesListPage() {
  const list = useNotificationTemplatesList();
  const columns = useTemplateColumns({
    isUpdating: list.isUpdating,
    onToggleActive: (id, isActive) => void list.onToggleActive(id, isActive),
  });

  return (
    <ListPage
      title="Notification Templates"
      description="Message templates used by notification events and campaigns."
      actions={
        <Button asChild>
          <Link to="/notification-hub/templates/new">Add template</Link>
        </Button>
      }
    >
      <ServerDataTable
        label="Notification templates"
        tableId="notification-templates"
        columns={columns}
        getRowId={getRowId}
        sorting={list.table.sorting}
        onSortingChange={list.table.onSortingChange}
        emptyTitle={list.filtered ? 'No templates match these filters' : 'No templates found'}
        toolbar={
          <FilterBar
            search={{
              value: list.table.search,
              onChange: list.table.setSearch,
              placeholder: 'Search template',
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
