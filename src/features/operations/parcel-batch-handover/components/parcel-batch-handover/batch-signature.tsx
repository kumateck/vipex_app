import { Button } from '@/components/ui/button';
import { WacomCaptureButton } from '@/features/security/wacom-signature-pad';
import { isReceiverCashierSignature } from '@/shared/shipments/receiver-cashier-signature';
import type { useWebBatchHandover } from '../../hooks/web';
import { useBatchTopazSignature } from '../../hooks/web';
import { BatchMobileSignature } from './batch-mobile-signature';
import { BatchSignaturePreview } from './batch-signature-preview';

export function BatchSignature({
  flow,
  allowUsbPads,
}: {
  flow: ReturnType<typeof useWebBatchHandover>;
  allowUsbPads: boolean;
}) {
  const topaz = useBatchTopazSignature(flow.setSignature);
  const signed = flow.signature && isReceiverCashierSignature(flow.signature);
  const disabled =
    flow.busy || topaz.busy || flow.mobileSignature.busy || flow.mobileSignature.checking;

  if (flow.mobileSignature.status) return <BatchMobileSignature flow={flow} />;

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">Receiver signature for all selected parcels</p>
      <Button
        variant="outline"
        disabled={disabled}
        onClick={() => void flow.mobileSignature.request()}
      >
        Request signature on mobile
      </Button>
      {flow.mobileSignature.error ? (
        <div role="alert" className="space-y-2 text-sm text-destructive">
          <p>{flow.mobileSignature.error}</p>
          <Button variant="outline" onClick={flow.mobileSignature.retry}>
            Retry signature check
          </Button>
        </div>
      ) : null}
      <BatchSignaturePreview
        signature={flow.signature}
        disabled={disabled}
        onChange={flow.setSignature}
      />
      {allowUsbPads && (
        <WacomCaptureButton
          disabled={disabled}
          onCapture={(signatureImage) => flow.setSignature({ source: 'wacom', signatureImage })}
        />
      )}
      {allowUsbPads && topaz.available ? (
        <Button variant="outline" disabled={disabled} onClick={() => void topaz.capture()}>
          Sign on Topaz
        </Button>
      ) : null}
      {topaz.error ? (
        <p role="alert" className="text-sm text-destructive">
          {topaz.error}
        </p>
      ) : null}
      {flow.signature && !signed ? (
        <p role="alert" className="text-sm text-destructive">
          Clear the signature and sign again.
        </p>
      ) : null}
      <Button disabled={disabled || !signed} onClick={() => void flow.confirm()}>
        {flow.totalPsw > 0 ? 'Confirm payment and hand over' : 'Confirm received'} ·{' '}
        {flow.selected.length} parcels
      </Button>
    </div>
  );
}
