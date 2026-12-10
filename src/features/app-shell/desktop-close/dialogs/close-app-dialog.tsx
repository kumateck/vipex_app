import { memo } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { describeCloseApp, type CloseAppContext } from '../utils/close-app-message';

export interface CloseAppDialogProps extends CloseAppContext {
  open: boolean;
  onClose: () => void;
  onCancel: () => void;
}

/** Confirms closing the desktop app, naming an unsaved form or a call that would be lost. */
export const CloseAppDialog = memo(function CloseAppDialog({
  open,
  onClose,
  onCancel,
  ...context
}: CloseAppDialogProps) {
  const risky = context.unsavedChanges || context.callInProgress;
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onCancel();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Close ViPex?</AlertDialogTitle>
          <AlertDialogDescription>{describeCloseApp(context)}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant={risky ? 'destructive' : 'default'}
            onClick={(event) => {
              // Keep Radix from closing first: its close would run onCancel.
              event.preventDefault();
              onClose();
            }}
          >
            Close
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
});
