import { lazy, Suspense, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { isReceiverCashierSignature } from '@/shared/shipments/receiver-cashier-signature';

const CaptureDialog = lazy(() =>
  import('../../dialogs/wacom-capture-dialog').then(({ WacomCaptureDialog }) => ({
    default: WacomCaptureDialog,
  })),
);

type Props = {
  disabled?: boolean;
  onCapture?: (image: string) => void | Promise<void>;
};

export function WacomCaptureButton({ disabled, onCapture }: Props) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const trigger = useRef<HTMLButtonElement>(null);

  function close() {
    setOpen(false);
    requestAnimationFrame(() => trigger.current?.focus());
  }

  async function accept(image: string) {
    if (!isReceiverCashierSignature({ source: 'wacom', signatureImage: image })) {
      throw new Error('Could not read the Wacom signature. Try signing again.');
    }
    if (onCapture) await onCapture(image);
    else toast.success('Wacom signature pad test passed.');
  }

  async function run(capture: () => Promise<string | null>) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    try {
      const image = await capture();
      if (image) await accept(image);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Could not capture the Wacom signature.',
      );
    } finally {
      locked.current = false;
      setBusy(false);
      requestAnimationFrame(() => trigger.current?.focus());
    }
  }

  function start() {
    const api = window.api;
    if (api?.captureWacomSignature) void run(api.captureWacomSignature);
    else if (api?.printHtml) {
      toast.error('Use the updated Vipex Desktop on Windows for Wacom capture.');
    } else if (!window.isSecureContext) {
      toast.error('Open Vipex over HTTPS to use the Wacom signature pad.');
    } else setOpen(true);
  }

  return (
    <>
      <Button ref={trigger} variant="outline" disabled={disabled || busy || open} onClick={start}>
        {busy ? 'Working…' : onCapture ? 'Sign on Wacom' : 'Test Wacom signature pad'}
      </Button>
      {open ? (
        <Suspense fallback={<p role="status">Loading Wacom capture…</p>}>
          <CaptureDialog
            onCancel={close}
            onCapture={(image) => {
              close();
              void run(async () => image);
            }}
          />
        </Suspense>
      ) : null}
    </>
  );
}
