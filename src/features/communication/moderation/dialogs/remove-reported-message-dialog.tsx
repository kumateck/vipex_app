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

type Props = {
  senderName: string | null;
  isRemoving: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

/** Confirms removing a reported message for everyone in the conversation. */
export function RemoveReportedMessageDialog({
  senderName,
  isRemoving,
  onCancel,
  onConfirm,
}: Props) {
  return (
    <AlertDialog open onOpenChange={(open) => (open ? undefined : onCancel())}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remove this message?</AlertDialogTitle>
          <AlertDialogDescription>
            The message from {senderName ?? 'this person'} is replaced with “This message was
            deleted” for everyone in the conversation, and every open report on it is closed.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isRemoving}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isRemoving}
            onClick={(event) => {
              event.preventDefault();
              onConfirm();
            }}
          >
            {isRemoving ? 'Removing…' : 'Remove message'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
