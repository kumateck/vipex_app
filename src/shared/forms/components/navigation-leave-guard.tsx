import { LeaveFormDialog } from '../dialogs/leave-form-dialog';
import { useNavigationLeaveGuard } from '../hooks/use-navigation-leave-guard';

/** Mount once inside the data router (the root route); forms register through the registry. */
export function NavigationLeaveGuard() {
  const { open, leave, stay } = useNavigationLeaveGuard();
  return <LeaveFormDialog open={open} onLeave={leave} onStay={stay} />;
}
