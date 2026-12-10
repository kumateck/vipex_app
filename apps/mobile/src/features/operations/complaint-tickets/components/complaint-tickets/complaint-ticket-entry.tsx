import { ComplaintTicketDialog } from '../../dialogs/complaint-ticket-dialog';
import { Button } from '@mobile/components/ui/v2';
import { useComplaintTicket } from '../../hooks/use-complaint-ticket';

export function ComplaintTicketEntry() {
  const state = useComplaintTicket();
  if (!state.enabled) return null;
  return (
    <>
      <Button
        title="Create complaint ticket"
        variant="secondary"
        onPress={() => state.setOpen(true)}
      />
      {state.open ? <ComplaintTicketDialog state={state} /> : null}
    </>
  );
}
