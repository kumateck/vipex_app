import { AppButton } from '@mobile/components/ui/mobile';
import { ComplaintTicketDialog } from '../../dialogs/complaint-ticket-dialog';
import { useComplaintTicket } from '../../hooks/use-complaint-ticket';

export function ComplaintTicketEntry() {
  const state = useComplaintTicket();
  if (!state.enabled) return null;
  return (
    <>
      <AppButton
        title="Create complaint ticket"
        variant="secondary"
        onPress={() => state.setOpen(true)}
      />
      {state.open ? <ComplaintTicketDialog state={state} /> : null}
    </>
  );
}
