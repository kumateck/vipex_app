import { useMemo, useState } from 'react';
import { useListBranchOptionsQuery } from '@/features/branches/api/branches.api';
import { useListLocationOptionsQuery } from '@/features/locations/api/locations.api';
import { useListUserOptionsQuery } from '@/features/users/api/users.api';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { PermissionKeys } from '@/shared/permissions/constants';
import { ALL } from '@/shared/layout';
import { useAuthStore } from '@/stores/auth-store';
import { useListItSupportTicketsQuery } from '../api/it-support.api';
import { useItSupportTicketEdits } from './use-it-support-ticket-edits';

const orUndefined = (value: string) => (value === ALL ? undefined : value);

/** Tickets list: server filters, option lookups for names, and the update dialog state. */
export function useItSupportTicketsList() {
  const user = useAuthStore((state) => state.user);
  const companyId = user?.company?.id ?? null;
  const permissions = user?.permissions ?? [];
  const canManageTickets = permissions.includes(PermissionKeys.CanUpdateItSupportTickets);
  const canReopen = permissions.includes(PermissionKeys.CanReopenItSupportTickets);

  const [status, setStatus] = useState(ALL);
  const [priority, setPriority] = useState(ALL);
  const [assignedTo, setAssignedTo] = useState(ALL);
  const [branch, setBranchState] = useState(ALL);
  const [location, setLocation] = useState(ALL);

  const query = useMemo(
    () => ({
      status: orUndefined(status),
      priority: orUndefined(priority),
      assignedToUserId: orUndefined(assignedTo),
      branchId: orUndefined(branch),
      locationId: orUndefined(location),
    }),
    [assignedTo, branch, location, priority, status],
  );

  const tickets = useListItSupportTicketsQuery(query);
  const { data: userOptions = [] } = useListUserOptionsQuery();
  const companyArg = companyId ? { companyId } : undefined;
  const { data: branchOptions = [] } = useListBranchOptionsQuery(companyArg, { skip: !companyId });
  const { data: locationOptions = [] } = useListLocationOptionsQuery(companyArg, {
    skip: !companyId,
  });

  const names = useMemo(
    () => ({
      user: new Map(userOptions.map((option) => [option.id, option.fullname ?? option.email])),
      branch: new Map(branchOptions.map((option) => [option.id, option.name])),
      location: new Map(locationOptions.map((option) => [option.id, option.name])),
    }),
    [branchOptions, locationOptions, userOptions],
  );

  const setBranch = (value: string) => {
    setBranchState(value);
    setLocation(ALL);
  };
  const resetFilters = () => {
    setStatus(ALL);
    setPriority(ALL);
    setAssignedTo(ALL);
    setBranch(ALL);
  };

  return {
    tickets: tickets.data,
    loading: tickets.isLoading,
    refreshing: tickets.isFetching,
    error: tickets.error ? getErrorMessage(tickets.error, 'Could not load tickets.') : null,
    refetch: tickets.refetch,
    filters: { status, priority, assignedTo, branch, location },
    setStatus,
    setPriority,
    setAssignedTo,
    setBranch,
    setLocation,
    resetFilters,
    filtersActive: [status, priority, assignedTo, branch, location].some((value) => value !== ALL),
    userOptions,
    branchOptions,
    locationOptions,
    filteredLocationOptions:
      branch === ALL
        ? locationOptions
        : locationOptions.filter((option) => option.branchId === branch),
    names,
    canManageTickets,
    edits: useItSupportTicketEdits(canReopen),
  };
}
