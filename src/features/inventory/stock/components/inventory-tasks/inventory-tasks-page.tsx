import { useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ClientDataTable } from '@/shared/datatable';
import { FilterBar, ListPage } from '@/shared/layout';
import { ALL_STATUSES, useInventoryTasksList } from '../../hooks/use-inventory-tasks-list';
import type { InventoryTask } from '../../types/inventory-stock.types';
import { INVENTORY_TASK_STATUS } from '../../utils/inventory-task-labels';
import { useInventoryTaskColumns } from './use-inventory-task-columns';

const getRowId = (task: InventoryTask) => task.id;

/** Reference implementation of the ERP list template (docs/PAGE_LAYOUTS.md). */
export function InventoryTasksPage() {
  const list = useInventoryTasksList();
  const navigate = useNavigate();
  const columns = useInventoryTaskColumns({
    isUpdating: list.isUpdating,
    onStart: list.start,
    onComplete: list.complete,
  });
  const openTask = useCallback(
    (task: InventoryTask) => navigate(`/inventory/tasks/view/${task.id}`),
    [navigate],
  );

  return (
    <ListPage
      title="Inventory tasks"
      description="Pick, pack, dispatch and cycle-count work for your warehouses."
      actions={
        <Button asChild>
          <Link to="/inventory/tasks/new">New task</Link>
        </Button>
      }
    >
      <ClientDataTable
        label="Inventory tasks"
        tableId="inventory-tasks"
        columns={columns}
        getRowId={getRowId}
        rows={list.rows}
        loading={list.loading}
        refreshing={list.refreshing}
        error={list.error ? 'Inventory tasks could not be loaded.' : null}
        onRetry={list.retry}
        onRowOpen={openTask}
        columnToggle
        emptyTitle={list.filtered ? 'No tasks match these filters' : 'No inventory tasks yet'}
        emptyDescription={list.filtered ? undefined : 'Create a task to plan warehouse work.'}
        toolbar={
          <FilterBar
            search={{ value: list.search, onChange: list.setSearch, placeholder: 'Search tasks' }}
            active={list.filtered}
            onReset={list.resetFilters}
          >
            <Select value={list.status} onValueChange={list.setStatus}>
              <SelectTrigger aria-label="Status" className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_STATUSES}>All statuses</SelectItem>
                {Object.entries(INVENTORY_TASK_STATUS).map(([value, status]) => (
                  <SelectItem key={value} value={value}>
                    {status.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterBar>
        }
      />
    </ListPage>
  );
}
