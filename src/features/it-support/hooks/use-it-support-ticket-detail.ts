import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useListBranchOptionsQuery } from '@/features/branches/api/branches.api';
import { useListLocationOptionsQuery } from '@/features/locations/api/locations.api';
import { useListUserOptionsQuery } from '@/features/users/api/users.api';
import { PermissionKeys } from '@/shared/permissions/constants';
import { useAuthStore } from '@/stores/auth-store';
import {
  useCreateItSupportTicketNoteMutation,
  useGetItSupportTicketQuery,
  useListItSupportTicketEventsQuery,
} from '../api/it-support.api';

/** Ticket, its timeline, display names, and the add-comment action (same rules as before). */
export function useItSupportTicketDetail() {
  const { id = '' } = useParams<{ id: string }>();
  const [note, setNote] = useState('');
  const user = useAuthStore((state) => state.user);
  const companyId = user?.company?.id ?? null;
  const companyArg = companyId ? { companyId } : undefined;
  const { data: userOptions = [] } = useListUserOptionsQuery();
  const { data: branchOptions = [] } = useListBranchOptionsQuery(companyArg, { skip: !companyId });
  const { data: locationOptions = [] } = useListLocationOptionsQuery(companyArg, {
    skip: !companyId,
  });
  const ticketQuery = useGetItSupportTicketQuery(id, { skip: !id });
  const eventsQuery = useListItSupportTicketEventsQuery(id, { skip: !id });
  const [createNote, { isLoading: isCreatingNote }] = useCreateItSupportTicketNoteMutation();

  const ticket = ticketQuery.data;
  const canManageTickets = (user?.permissions ?? []).includes(
    PermissionKeys.CanUpdateItSupportTickets,
  );

  const submitNote = async () => {
    const value = note.trim();
    if (!value) {
      toast.error('Note is required');
      return;
    }
    try {
      await createNote({ id, note: value }).unwrap();
      setNote('');
      toast.success('Internal note added');
      await Promise.all([eventsQuery.refetch(), ticketQuery.refetch()]);
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to add internal note');
    }
  };

  const assignedUser = ticket?.assignedToUserId
    ? userOptions.find((option) => option.id === ticket.assignedToUserId)
    : null;

  return {
    id,
    ticket,
    loading: ticketQuery.isLoading,
    error: ticketQuery.error,
    retry: () => void ticketQuery.refetch(),
    events: eventsQuery.data ?? [],
    eventsLoading: eventsQuery.isLoading,
    note,
    setNote,
    submitNote,
    isCreatingNote,
    canAddComment: canManageTickets || (Boolean(ticket) && ticket?.assignedToUserId === user?.id),
    labels: {
      assignedTo: ticket?.assignedToUserId
        ? (assignedUser?.fullname ?? assignedUser?.email ?? 'Assigned user')
        : '-',
      branch: ticket?.branchId
        ? (branchOptions.find((option) => option.id === ticket.branchId)?.name ?? 'Unknown branch')
        : '-',
      location: ticket?.locationId
        ? (locationOptions.find((option) => option.id === ticket.locationId)?.name ??
          'Unknown location')
        : '-',
    },
  };
}
