import { CALL_RESULT_LABELS } from '@/shared/shipments/call-center-attempt';
import { parcelStatusLabel } from '@/shared/shipments/parcel-status-labels';
import type { ParcelSearchRow } from '../../api/parcel.api';
import { formatCallQueuePayment, formatPhones, type CallQueuePayment } from './utils';

type PrintableCall = Pick<
  ParcelSearchRow,
  | 'id'
  | 'bookingCode'
  | 'trackingCode'
  | 'parcelDetails'
  | 'receiverName'
  | 'receiverPhone'
  | 'receiverPhone2'
  | 'status'
  | 'callCenterCalledAt'
  | 'callCenterAttempt'
  | 'destinationName'
  | 'callSender'
  | 'senderName'
  | 'senderPhone'
  | 'senderPhone2'
> &
  CallQueuePayment;

export function CallQueuePrintDocument({
  rows,
  selected,
  page,
}: {
  rows: PrintableCall[];
  selected: boolean;
  page: number;
}) {
  const branch = rows[0]?.destinationName;
  return (
    <section className="call-queue-document">
      <h1>Call Center Queue</h1>
      <p>
        {branch ? `${branch} · ` : ''}
        {selected ? 'Selected calls' : `Page ${page}`} · {rows.length} parcels
      </p>
      <table>
        <thead>
          <tr>
            <th scope="col">Booking / Tracking</th>
            <th scope="col">Parcel</th>
            <th scope="col">Contact</th>
            <th scope="col">Payment</th>
            <th scope="col">Parcel status</th>
            <th scope="col">Call result</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td>
                {row.bookingCode}
                <br />
                {row.trackingCode}
              </td>
              <td>{row.parcelDetails || '—'}</td>
              <td>
                {row.receiverName ?? '—'}
                <br />
                {formatPhones(row.receiverPhone, row.receiverPhone2)}
                {row.callSender ? (
                  <div>
                    Call sender · {row.senderName ?? '—'}
                    <br />
                    {formatPhones(row.senderPhone, row.senderPhone2)}
                  </div>
                ) : null}
              </td>
              <td>{formatCallQueuePayment(row)}</td>
              <td>{parcelStatusLabel(row.status)}</td>
              <td>
                {row.callCenterAttempt
                  ? CALL_RESULT_LABELS[row.callCenterAttempt.result]
                  : row.callCenterCalledAt
                    ? 'Called'
                    : 'Not called'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
