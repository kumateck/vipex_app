import { resolveParcelExemptionType } from '@/shared/customers/customer-types';
import { getParcelChargeValidationError } from '@/shared/shipments/parcel-charge-policy';
import type { ParcelBookingFormValues } from './parcel-form.types';

export function getParcelCreateChargeError(
  { sender, parcels }: ParcelBookingFormValues,
  amounts: Array<{ charge: number; partial: number }>,
) {
  for (const [index, parcel] of parcels.entries()) {
    const { charge = 0, partial = 0 } = amounts[index] ?? {};
    const isSplit = parcel.paymentResponsibility === 'SPLIT';
    const receiverDue =
      parcel.paymentResponsibility === 'RECEIVER'
        ? charge
        : isSplit
          ? Math.max(charge - partial, 0)
          : 0;
    const error = getParcelChargeValidationError({
      chargeExemptCustomerType: resolveParcelExemptionType(
        sender.customerType,
        parcel.receiver.customerType,
      ),
      chargeCedis: charge,
      plannedToBePaidCedis: receiverDue,
    });
    if (error) return `Parcel ${index + 1}: ${error}`;
    if (!isSplit) continue;
    if (partial <= 0) return `Sender partial payment is required for parcel ${index + 1}`;
    if (partial >= charge)
      return `Sender partial payment must be less than total charge for parcel ${index + 1}`;
  }
  return null;
}
