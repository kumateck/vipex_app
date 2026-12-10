import { useCallWorkspaceStore } from '@/features/communication/call-workspace/store/call-workspace-store';
import { useHasDirtyForms } from '@/shared/forms/hooks/use-has-dirty-forms';
import { CloseAppDialog } from '../../dialogs/close-app-dialog';
import { useDesktopCloseRequest } from '../../hooks/use-desktop-close-request';

/** Answers the desktop shell's close request with a "Close ViPex?" dialog. Mount once in `App`. */
export function DesktopCloseGuard() {
  const { open, confirmClose, cancelClose } = useDesktopCloseRequest();
  const unsavedChanges = useHasDirtyForms();
  const callInProgress = useCallWorkspaceStore((state) => state.active !== null);
  return (
    <CloseAppDialog
      open={open}
      unsavedChanges={unsavedChanges}
      callInProgress={callInProgress}
      onClose={confirmClose}
      onCancel={cancelClose}
    />
  );
}
