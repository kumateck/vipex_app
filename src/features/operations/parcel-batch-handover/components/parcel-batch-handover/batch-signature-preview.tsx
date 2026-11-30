import { lazy, Suspense } from 'react';
import { Button } from '@/components/ui/button';
import type { ReceiverCashierSignature } from '@/shared/shipments/receiver-cashier-signature';

const SignaturePad = lazy(() =>
  import('@/components/ui/handover-signature-pad').then(({ HandoverSignaturePad }) => ({
    default: HandoverSignaturePad,
  })),
);

export function BatchSignaturePreview({
  signature,
  disabled,
  onChange,
}: {
  signature?: ReceiverCashierSignature;
  disabled: boolean;
  onChange: (signature?: ReceiverCashierSignature) => void;
}) {
  if (signature && signature.source !== 'touchscreen') {
    return (
      <div className="space-y-2">
        <img
          src={signature.signatureImage}
          alt="Captured receiver signature"
          className="max-h-32 rounded-md border bg-white"
        />
        <Button variant="outline" disabled={disabled} onClick={() => onChange()}>
          Clear signature
        </Button>
      </div>
    );
  }

  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Loading signature pad…</p>}>
      <SignaturePad
        disabled={disabled}
        onChange={(signatureImage) =>
          onChange(signatureImage ? { source: 'touchscreen', signatureImage } : undefined)
        }
      />
    </Suspense>
  );
}
