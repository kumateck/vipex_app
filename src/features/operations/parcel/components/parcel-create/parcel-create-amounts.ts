import { resolveParcelExemptionType } from '@/shared/customers/customer-types';
import { getParcelChargeValidationError } from '@/shared/shipments/parcel-charge-policy';
import { parseAmount } from './parcel-create-form.utils';
import type { ParcelBookingFormValues, PaymentResponsibility } from './parcel-form.types';

export type ParcelAmounts = { charge: number; value: number; partial: number };

/** Parsed charge, declared value and sender part-payment per parcel (throws on bad input, as before). */
export function readParcelAmounts(values: ParcelBookingFormValues): ParcelAmounts[] {
  return values.parcels.map((parcel, index) => ({
    charge: parseAmount(parcel.charge, `charge for parcel ${index + 1}`),
    value: parseAmount(parcel.parcelValue, `parcel value for parcel ${index + 1}`),
    partial: parseAmount(
      parcel.senderPartialPayment,
      `sender partial payment for parcel ${index + 1}`,
    ),
  }));
}

/** What the receiver still owes: all of it, the rest after a part-payment, or nothing. */
export function plannedToBePaidCedis(
  responsibility: PaymentResponsibility,
  charge: number,
  partial: number,
): number {
  if (responsibility === 'RECEIVER') return charge;
  if (responsibility === 'SPLIT') return Math.max(charge - partial, 0);
  return 0;
}

/** The first charge-policy or part-payment problem, worded as before, or `null`. */
export function findParcelAmountError(
  values: ParcelBookingFormValues,
  amounts: readonly ParcelAmounts[],
): string | null {
  for (let index = 0; index < values.parcels.length; index += 1) {
    const parcel = values.parcels[index];
    if (!parcel) continue;
    const charge = amounts[index]?.charge ?? 0;
    const partial = amounts[index]?.partial ?? 0;
    const chargeValidationError = getParcelChargeValidationError({
      chargeExemptCustomerType: resolveParcelExemptionType(
        values.sender.customerType,
        parcel.receiver.customerType,
      ),
      chargeCedis: charge,
      plannedToBePaidCedis: plannedToBePaidCedis(parcel.paymentResponsibility, charge, partial),
    });
    if (chargeValidationError) return `Parcel ${index + 1}: ${chargeValidationError}`;
    if (parcel.paymentResponsibility === 'SPLIT') {
      if (partial <= 0) return `Sender partial payment is required for parcel ${index + 1}`;
      if (partial >= charge) {
        return `Sender partial payment must be less than total charge for parcel ${index + 1}`;
      }
    }
  }
  return null;
}
