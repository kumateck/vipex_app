import { parcelStatusLabel } from '@/shared/shipments/parcel-status-labels';
import type { ParcelSearchRow } from '../../api/parcel.api';
import { formatPhones, formatReceivedAt } from '../parcel-status/utils';
import { daysWaitingLabel } from './use-received-not-delivered-columns';

export type PrintableReceivedParcel = Pick<
  ParcelSearchRow,
  | 'id'
  | 'bookingCode'
  | 'trackingCode'
  | 'parcelDetails'
  | 'receiverName'
  | 'receiverPhone'
  | 'receiverPhone2'
  | 'status'
  | 'receivedAt'
  | 'ageingDays'
  | 'destinationName'
>;

/** A4 list: every matching parcel with its received date, days waiting and current status. */
export function ReceivedNotDeliveredPrintDocument({
  rows,
  filterLabel,
  truncated,
}: {
  rows: PrintableReceivedParcel[];
  filterLabel: string;
  truncated: boolean;
}) {
  const branch = rows[0]?.destinationName;
  return (
    <section className="received-not-delivered-document">
      <h1>Received, Not Delivered</h1>
      <p>
        {branch ? `${branch} · ` : ''}
        {filterLabel} · {rows.length} parcels{truncated ? ' (first parcels only)' : ''}
      </p>
      <table>
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">Booking / Tracking</th>
            <th scope="col">Parcel</th>
            <th scope="col">Receiver</th>
            <th scope="col">Received</th>
            <th scope="col">Waiting</th>
            <th scope="col">Current status</th>
            <th scope="col">Checked</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.id}>
              <td>{index + 1}</td>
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
              </td>
              <td>{formatReceivedAt(row.receivedAt)}</td>
              <td>{daysWaitingLabel(row)}</td>
              <td>{parcelStatusLabel(row.status)}</td>
              <td />
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
