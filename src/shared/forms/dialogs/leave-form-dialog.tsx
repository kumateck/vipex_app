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

export interface LeaveFormDialogProps {
  open: boolean;
  /** Discard the unsaved changes and carry on with the navigation or close. */
  onLeave: () => void;
  /** Cancel the navigation or close and go back to the form. */
  onStay: () => void;
}

/** Asks before unsaved form changes are dropped by leaving the page or closing a dialog. */
export function LeaveFormDialog({ open, onLeave, onStay }: LeaveFormDialogProps) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onStay();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Leave without saving?</AlertDialogTitle>
          <AlertDialogDescription>
            Your changes on this form have not been saved and will be lost.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep editing</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={(event) => {
              // Keep Radix from closing first: its close would run onStay and cancel the leave.
              event.preventDefault();
              onLeave();
            }}
          >
            Leave
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
