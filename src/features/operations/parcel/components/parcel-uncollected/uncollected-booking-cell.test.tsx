import { expect, test } from 'bun:test';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ParcelSearchRow } from '../../api/parcel.api';
import { useUncollectedColumns } from './use-uncollected-columns';

const parcel = {
  id: 'p1',
  bookingCode: 'KUD7161163T',
  pickupLocationName: 'Circle',
  receivingOfficeName: 'Kumasi Office',
  storageChargePsw: 0,
} as unknown as ParcelSearchRow;

function BookingCell() {
  const booking = useUncollectedColumns().find((column) => column.id === 'booking');
  const render = booking?.cell as (ctx: { row: { original: ParcelSearchRow } }) => ReactNode;
  return <>{render({ row: { original: parcel } })}</>;
}

test('booking code and pickup office sit on separate lines', () => {
  const html = renderToStaticMarkup(<BookingCell />);
  expect(html).toContain('flex flex-col');
  expect(html).toContain('<span class="font-medium">KUD7161163T</span>');
  expect(html).toContain('Circle → Kumasi Office');
});
