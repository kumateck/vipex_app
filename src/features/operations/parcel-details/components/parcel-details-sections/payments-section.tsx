import { customerTypeLabel } from '@/shared/customers/customer-types';
import { ParcelCreditChargeAction } from '@/features/operations/parcel-credit-charge';
import { memo } from 'react';
import type { ParcelFullDetails } from '@/features/operations/parcel/api/parcel.api';
import { paymentMethodLabel } from '@/features/operations/parcel/components/parcel-super-search/utils';
import { formatMoney } from '../../utils/parcel-details-format';
import { PaymentRecordsTable } from './payment-records-table';
import { DetailCard, DetailGrid, EmptyNote } from '../detail-grid/detail-grid';

export const PaymentsSection = memo(function PaymentsSection({
  details,
}: {
  details: ParcelFullDetails;
}) {
  const { parcel, summary, payments } = details;
  const userNames = details.userNames ?? {};

  return (
    <div className="space-y-4">
      <DetailCard title="Charges">
        <DetailGrid
          items={[
            parcel.chargeExemptCustomerType != null
              ? {
                  label: 'Charge status',
                  value: `${customerTypeLabel(parcel.chargeExemptCustomerType)} — Exempt from every charge`,
                }
              : null,
            { label: 'Parcel Charge', value: formatMoney(parcel.chargePsw) },
            {
              label: 'To Be Paid by Receiver (planned)',
              value: formatMoney(parcel.plannedToBePaidPsw),
            },
            { label: 'Planned Payment Method', value: paymentMethodLabel(parcel.method) },
            { label: 'Paid (parcel charge)', value: formatMoney(summary?.paidPrincipalPsw) },
            { label: 'Paid by Sender', value: formatMoney(summary?.senderPaidPrincipalPsw) },
            { label: 'Paid by Receiver', value: formatMoney(summary?.receiverPaidPrincipalPsw) },
            {
              label: 'Outstanding (parcel charge)',
              value: formatMoney(summary?.outstandingPrincipalPsw),
            },
            {
              label: 'Delivery Fee',
              value: formatMoney(summary?.deliveryFeePsw ?? details.delivery?.chargePsw),
            },
            {
              label: 'Outstanding Delivery Fee',
              value: formatMoney(summary?.outstandingDeliveryFeePsw),
            },
          ]}
        />
        {parcel.chargePsw === 0 && parcel.chargeExemptCustomerType == null ? (
          <div className="mt-4">
            <ParcelCreditChargeAction
              key={parcel.id}
              parcelId={parcel.id}
              bookingCode={parcel.bookingCode}
              chargePsw={parcel.chargePsw}
              senderName={parcel.senderNameSnapshot}
            />
          </div>
        ) : null}
      </DetailCard>
      <DetailCard title={`Payment Records (${payments.length})`}>
        {payments.length === 0 ? (
          <EmptyNote>No payments recorded.</EmptyNote>
        ) : (
          <PaymentRecordsTable payments={payments} userNames={userNames} />
        )}
      </DetailCard>
    </div>
  );
});
