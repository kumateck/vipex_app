import { CallSenderBadge } from '../call-sender-badge';
import { ParcelPickupOffice } from '@/features/operations/parcel-receiving-office';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';
import { PaymentMethod } from '@/db/schemas/enums';
import { MomoRequestToPayPanel } from '@/features/operations/momo/components/momo-request-to-pay-panel';
import { ShelfPickupReassignmentLink } from '../parcel-shelf-pickup-reassignment';
import { StorageClearanceBlockAlert } from './storage-clearance-block-alert';
import { PAYMENT_METHOD_OPTIONS } from './receiver-cashier-constants';
import { formatCurrency, formatDateTime, formatStorageCharge } from './receiver-cashier-utils';
import type { useParcelReceiverCashierWorkflow } from './use-parcel-receiver-cashier-workflow';

type WorkflowContext = ReturnType<typeof useParcelReceiverCashierWorkflow>['context'];
type WorkflowDialog = ReturnType<typeof useParcelReceiverCashierWorkflow>['dialog'];
type SelectedParcel = NonNullable<WorkflowDialog['selectedParcel']>;

export function ReceiverPaymentPrimarySections({
  context,
  dialog,
  parcel,
}: {
  context: WorkflowContext;
  dialog: WorkflowDialog;
  parcel: SelectedParcel;
}) {
  return (
    <>
      {dialog.blockingStorageClearance ? (
        <StorageClearanceBlockAlert status={dialog.blockingStorageClearance.status} />
      ) : null}
      <StorageChargeSummary dialog={dialog} parcel={parcel} />
      <ParcelSummary dialog={dialog} parcel={parcel} />
      {parcel.method !== PaymentMethod.CREDIT || dialog.storageOutstandingPsw > 0 ? (
        <PaymentInputs dialog={dialog} parcel={parcel} />
      ) : null}
      <StorageWaiver context={context} dialog={dialog} parcel={parcel} />
      <PickerAndMomo context={context} dialog={dialog} parcel={parcel} />
    </>
  );
}

function StorageChargeSummary({
  dialog,
  parcel,
}: {
  dialog: WorkflowDialog;
  parcel: SelectedParcel;
}) {
  return (
    <div className="rounded-md border p-3 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">Storage Charge Summary</p>
        <Badge variant={parcel.isParcelAged ? 'destructive' : 'outline'}>
          {parcel.isParcelAged ? 'Aged Parcel' : 'Not Aged'}
        </Badge>
      </div>
      <div className="grid gap-2 text-sm md:grid-cols-2">
        <p>
          <strong>Received At:</strong> {formatDateTime(parcel.receivedAt)}
        </p>
        <p>
          <strong>Age:</strong> {parcel.ageingDays != null ? `${parcel.ageingDays} days` : '-'}
        </p>
        <p>
          <strong>Storage Starts:</strong> {formatDateTime(parcel.storageChargeStartAt)}
        </p>
        <p>
          <strong>Grace Period:</strong> {parcel.storageChargeGraceDays ?? 14} days
        </p>
        <p>
          <strong>Rate:</strong> {formatCurrency(parcel.storageFeePerDayPsw ?? 200)} / day
        </p>
        <p>
          <strong>Accrued Days:</strong> {parcel.storageChargeDays ?? 0}
        </p>
        <p className="md:col-span-2">
          <strong>Accrued Storage (Info):</strong> {formatStorageCharge(parcel)}
        </p>
        <p className="md:col-span-2">
          <strong>Outstanding Storage (Settlement):</strong>{' '}
          {formatCurrency(dialog.storageOutstandingPsw)}
        </p>
      </div>
    </div>
  );
}

function ParcelSummary({ dialog, parcel }: { dialog: WorkflowDialog; parcel: SelectedParcel }) {
  return (
    <div className="grid gap-2 text-sm">
      <p>
        <strong>Booking:</strong> {parcel.bookingCode}
      </p>
      <CallSenderBadge callSender={parcel.callSender} />
      <ParcelPickupOffice parcel={parcel} />
      <p>
        <strong>Receiver:</strong> {parcel.receiverName ?? '-'} ({parcel.receiverPhone ?? '-'})
      </p>
      <p>
        <strong>Parcel:</strong> {parcel.parcelDetails}
      </p>
      <p>
        <strong>Content:</strong> {parcel.parcelContent}
      </p>
      {parcel.method === PaymentMethod.CREDIT ? (
        <p>
          <strong>Payment:</strong> Customer credit
        </p>
      ) : (
        <p>
          <strong>Receiver Due:</strong> {formatCurrency(dialog.receiverDuePsw)}
        </p>
      )}
    </div>
  );
}

function PaymentInputs({ dialog, parcel }: { dialog: WorkflowDialog; parcel: SelectedParcel }) {
  return (
    <div className="space-y-2 rounded-md border p-3">
      {parcel.method !== PaymentMethod.CREDIT ? (
        <>
          <Label htmlFor="receiver-payment-amount">Payment Amount (GHS)</Label>
          <Input
            id="receiver-payment-amount"
            inputMode="decimal"
            value={dialog.paymentAmount}
            onChange={(event) => dialog.setPaymentAmount(event.target.value)}
            placeholder="0.00"
            disabled={dialog.receiverDuePsw <= 0}
          />
          <p className="text-xs text-muted-foreground">
            Base receiver due: {formatCurrency(dialog.receiverDuePsw)}. Suggested total with storage
            info: {formatCurrency(dialog.receiverDuePsw + (parcel.storageChargePsw ?? 0))}.
          </p>
        </>
      ) : null}
      <Label htmlFor="receiver-storage-amount">Storage Payment Amount (GHS)</Label>
      <Input
        id="receiver-storage-amount"
        inputMode="decimal"
        value={dialog.storagePaymentAmount}
        onChange={(event) => dialog.setStoragePaymentAmount(event.target.value)}
        placeholder="0.00"
        disabled={dialog.storageOutstandingPsw <= 0 || Boolean(dialog.blockingStorageClearance)}
      />
      <Label htmlFor="receiver-payment-method">Payment Method</Label>
      <Select value={dialog.paymentMethod} onValueChange={dialog.setPaymentMethod}>
        <SelectTrigger
          id="receiver-payment-method"
          disabled={dialog.receiverDuePsw <= 0 && dialog.storageOutstandingPsw <= 0}
        >
          <SelectValue placeholder="Select payment method" />
        </SelectTrigger>
        <SelectContent>
          {PAYMENT_METHOD_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={String(option.value)}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function StorageWaiver({
  context,
  dialog,
  parcel,
}: {
  context: WorkflowContext;
  dialog: WorkflowDialog;
  parcel: SelectedParcel;
}) {
  if (
    dialog.storageOutstandingPsw <= 0 ||
    dialog.blockingStorageClearance ||
    !context.canRequestStorageClearance
  )
    return null;
  return (
    <div className="space-y-2 rounded-md border p-3">
      <Label>Storage Fee Clearance</Label>
      <p className="text-sm text-muted-foreground">
        Submit the accrued days for approval. Finance execution reduces the storage balance.
        Remaining storage fees must be settled before handover.
      </p>
      <div className="flex justify-end">
        <Button asChild type="button" variant="outline">
          <Link
            to={`/parcels/storage-clearances/new?search=${encodeURIComponent(parcel.bookingCode)}`}
          >
            Request Clearance
          </Link>
        </Button>
      </div>
    </div>
  );
}

function PickerAndMomo({
  context,
  dialog,
  parcel,
}: {
  context: WorkflowContext;
  dialog: WorkflowDialog;
  parcel: SelectedParcel;
}) {
  return (
    <div className="space-y-2">
      <Label>Shelf Picker Staff</Label>
      {dialog.pickerStaffId ? (
        <div className="rounded-md border px-3 py-2 text-sm">
          {dialog.staffOptions.find((staff) => staff.id === dialog.pickerStaffId)?.fullname ??
            'Assigned shelf picker'}
        </div>
      ) : (
        <Select value={dialog.pickerStaffId} onValueChange={dialog.setPickerStaffId}>
          <SelectTrigger>
            <SelectValue placeholder="Select staff" />
          </SelectTrigger>
          <SelectContent>
            {dialog.staffOptions.map((staff) => (
              <SelectItem key={staff.id} value={staff.id}>
                {staff.fullname}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      <p className="text-xs text-muted-foreground">
        {context.cashierLocationName
          ? `Only active staff assigned to ${context.cashierLocationName} are shown.`
          : 'Your user account needs an assigned location before staff can be selected.'}
      </p>
      {dialog.parcelDetails?.parcel.shelfPickerStaffId ||
      dialog.parcelDetails?.pickupQueue?.pickerStaffId ? (
        <ShelfPickupReassignmentLink bookingCode={parcel.bookingCode} disabled={dialog.isSaving} />
      ) : null}
      {dialog.paymentMethod === String(PaymentMethod.MTN) ? (
        <MomoRequestToPayPanel
          parcelId={parcel.id}
          flow="receiver"
          amountCedis={Number(dialog.paymentAmount || 0) + Number(dialog.storagePaymentAmount || 0)}
          onConfirmed={dialog.setMomoTransactionId}
          disabled={dialog.isSaving}
        />
      ) : null}
    </div>
  );
}
