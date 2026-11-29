import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useWacomPad } from '../hooks/use-wacom-pad';

function CaptureContent({
  onCancel,
  onCapture,
}: {
  onCancel: () => void;
  onCapture: (image: string) => void;
}) {
  const pad = useWacomPad();
  const canUse = pad.signed && pad.state === 'ready' && !pad.clearing;
  return (
    <>
      <DialogHeader>
        <DialogTitle>Sign on Wacom</DialogTitle>
        <DialogDescription>Use the pen on your Wacom STU-300.</DialogDescription>
      </DialogHeader>
      {pad.state !== 'failed' ? (
        <p role="status" className="text-sm">
          {pad.state === 'connecting' ? 'Connecting to the pad…' : 'Ready to sign'}
        </p>
      ) : null}
      {pad.error ? (
        <p role="alert" className="text-sm text-destructive">
          {pad.error}
        </p>
      ) : null}
      <canvas
        ref={pad.canvas}
        width={640}
        height={160}
        className="aspect-[4/1] w-full rounded-md border bg-white"
        aria-label="Wacom signature preview"
      />
      <DialogFooter>
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button variant="outline" disabled={!canUse} onClick={() => void pad.clear()}>
          Clear
        </Button>
        <Button
          disabled={!canUse}
          onClick={() => {
            const image = pad.image();
            if (image) onCapture(image);
          }}
        >
          Use signature
        </Button>
      </DialogFooter>
    </>
  );
}

export function WacomCaptureDialog(props: Parameters<typeof CaptureContent>[0]) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) props.onCancel();
      }}
    >
      <DialogContent onInteractOutside={(event) => event.preventDefault()}>
        <CaptureContent {...props} />
      </DialogContent>
    </Dialog>
  );
}
