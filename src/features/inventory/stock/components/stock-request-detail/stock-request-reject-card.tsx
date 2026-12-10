import { PermissionGuard } from '@/components/permissions/permission-guard';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { FormSection } from '@/shared/layout';
import { PermissionKeys } from '@/shared/permissions/constants';

type StockRequestRejectCardProps = {
  rejectionReason: string;
  onRejectionReasonChange: (value: string) => void;
  onReject: () => void;
  isRejectingRequest: boolean;
};

export function StockRequestRejectCard({
  rejectionReason,
  onRejectionReasonChange,
  onReject,
  isRejectingRequest,
}: StockRequestRejectCardProps) {
  return (
    <PermissionGuard permissionKey={PermissionKeys.CanRejectStockRequest}>
      <FormSection title="Reject request" columns={1}>
        <Field>
          <FieldLabel htmlFor="rejectionReason">Reason (optional)</FieldLabel>
          <Textarea
            id="rejectionReason"
            value={rejectionReason}
            onChange={(event) => onRejectionReasonChange(event.target.value)}
            placeholder="Add rejection reason"
          />
        </Field>
        <Button
          className="w-fit"
          variant="destructive"
          onClick={onReject}
          disabled={isRejectingRequest}
        >
          {isRejectingRequest ? <Spinner /> : null}
          Reject
        </Button>
      </FormSection>
    </PermissionGuard>
  );
}
