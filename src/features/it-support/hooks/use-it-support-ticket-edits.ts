import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { useUpdateItSupportTicketMutation, type ItSupportTicket } from '../api/it-support.api';
import { STATUS_TRANSITIONS, TICKET_STATUSES } from '../utils/ticket-format';

export type RowEditState = {
  status: string;
  priority: string;
  assignedToUserId: string;
  branchId: string;
  locationId: string;
  note: string;
};

const EMPTY_ROW: RowEditState = {
  status: 'open',
  priority: 'medium',
  assignedToUserId: '',
  branchId: '',
  locationId: '',
  note: '',
};

/** Pending edits for the Update ticket dialog, keyed by ticket id; unchanged from the old page. */
export function useItSupportTicketEdits(canReopenClosedTickets: boolean) {
  const [editRows, setEditRows] = useState<Record<string, RowEditState>>({});
  const [submittingRowId, setSubmittingRowId] = useState<string | null>(null);
  const [editingTicket, setEditingTicket] = useState<ItSupportTicket | null>(null);
  const [updateTicket] = useUpdateItSupportTicketMutation();

  const getRowState = (ticket: ItSupportTicket): RowEditState =>
    editRows[ticket.id] ?? {
      status: ticket.status,
      priority: ticket.priority,
      assignedToUserId: ticket.assignedToUserId ?? '',
      branchId: ticket.branchId ?? '',
      locationId: ticket.locationId ?? '',
      note: '',
    };

  const setRowState = useCallback((ticketId: string, patch: Partial<RowEditState>) => {
    setEditRows((prev) => ({
      ...prev,
      [ticketId]: { ...(prev[ticketId] ?? EMPTY_ROW), ...patch },
    }));
  }, []);

  const onSaveRow = async (ticket: ItSupportTicket) => {
    const row = getRowState(ticket);
    setSubmittingRowId(ticket.id);
    try {
      await updateTicket({
        id: ticket.id,
        status: row.status,
        priority: row.priority,
        assignedToUserId: row.assignedToUserId.trim() || null,
        branchId: row.branchId.trim() || null,
        locationId: row.locationId.trim() || null,
        note: row.note.trim() || null,
      }).unwrap();
      toast.success('Ticket updated');
      setEditRows((prev) => {
        const next = { ...prev };
        delete next[ticket.id];
        return next;
      });
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to update ticket');
    } finally {
      setSubmittingRowId(null);
    }
  };

  const getAllowedStatuses = (ticket: ItSupportTicket) => {
    const current = ticket.status;
    if (current === 'closed' && !canReopenClosedTickets) return ['closed'];
    const candidates = [current, ...(STATUS_TRANSITIONS[current] ?? [])];
    return candidates.filter((status) =>
      TICKET_STATUSES.includes(status as (typeof TICKET_STATUSES)[number]),
    );
  };

  return {
    editingTicket,
    setEditingTicket,
    getRowState,
    setRowState,
    getAllowedStatuses,
    submittingRowId,
    onSaveRow,
  };
}
