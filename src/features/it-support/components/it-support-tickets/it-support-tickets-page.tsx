import { RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PermissionGuard } from '@/components/permissions/permission-guard';
import { Button } from '@/components/ui/button';
import { ClientDataTable } from '@/shared/datatable';
import { FilterBar, FilterSelect, ListPage } from '@/shared/layout';
import { PermissionKeys } from '@/shared/permissions/constants';
import { useItSupportTicketColumns } from '../../hooks/use-it-support-ticket-columns';
import { useItSupportTicketsList } from '../../hooks/use-it-support-tickets-list';
import {
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  prettyValue,
  toOptions,
} from '../../utils/ticket-format';
import { ItSupportTicketEditDialog } from './it-support-ticket-edit-dialog';

const STATUS_OPTIONS = toOptions(TICKET_STATUSES);
const PRIORITY_OPTIONS = toOptions(TICKET_PRIORITIES);
const named = (options: { id: string; name?: string; fullname?: string }[]) =>
  options.map((option) => ({ value: option.id, label: option.fullname ?? option.name ?? '' }));

export function ItSupportTicketsPage() {
  const list = useItSupportTicketsList();
  const { edits } = list;
  const columns = useItSupportTicketColumns(list.names, edits.setEditingTicket);

  return (
    <ListPage
      title="IT Support Tickets"
      description="Requests to the IT team, with their status, assignee and attachments."
      actions={
        <>
          <Button variant="outline" onClick={() => void list.refetch()}>
            <RefreshCw aria-hidden="true" />
            Refresh
          </Button>
          <PermissionGuard permissionKey={PermissionKeys.CanCreateItSupportTickets}>
            <Button asChild>
              <Link to="/it-support/tickets/new">Create ticket</Link>
            </Button>
          </PermissionGuard>
        </>
      }
    >
      <ClientDataTable
        label="IT support tickets"
        tableId="it-support-tickets"
        columns={columns}
        rows={list.tickets}
        getRowId={(ticket) => ticket.id}
        loading={list.loading}
        refreshing={list.refreshing}
        error={list.error}
        onRetry={() => void list.refetch()}
        emptyTitle="No IT support tickets found."
        toolbar={
          <FilterBar active={list.filtersActive} onReset={list.resetFilters}>
            <FilterSelect
              label="Status"
              allLabel="All status"
              value={list.filters.status}
              onChange={list.setStatus}
              options={STATUS_OPTIONS}
            />
            <FilterSelect
              label="Priority"
              allLabel="All priority"
              value={list.filters.priority}
              onChange={list.setPriority}
              options={PRIORITY_OPTIONS}
            />
            <FilterSelect
              label="Assigned to"
              allLabel="All assignees"
              value={list.filters.assignedTo}
              onChange={list.setAssignedTo}
              options={named(list.userOptions)}
            />
            <FilterSelect
              label="Branch"
              allLabel="All branches"
              value={list.filters.branch}
              onChange={list.setBranch}
              options={named(list.branchOptions)}
            />
            <FilterSelect
              label="Location"
              allLabel="All locations"
              value={list.filters.location}
              onChange={list.setLocation}
              options={named(list.filteredLocationOptions)}
            />
          </FilterBar>
        }
      />
      <ItSupportTicketEditDialog
        editingTicket={edits.editingTicket}
        onEditingTicketChange={edits.setEditingTicket}
        getRowState={edits.getRowState}
        setRowState={edits.setRowState}
        getAllowedStatuses={edits.getAllowedStatuses}
        priorities={TICKET_PRIORITIES}
        prettyValue={prettyValue}
        userOptions={list.userOptions}
        branchOptions={list.branchOptions}
        locationOptions={list.locationOptions}
        canManageTickets={list.canManageTickets}
        submittingRowId={edits.submittingRowId}
        onSaveRow={edits.onSaveRow}
      />
    </ListPage>
  );
}
