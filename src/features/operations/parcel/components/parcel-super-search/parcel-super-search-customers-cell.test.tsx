import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { ParcelSuperSearchCustomersCell } from './parcel-super-search-customers-cell';

const customers = {
  senderName: 'Example sender',
  senderPhone: '0200000001',
  receiverName: 'Example receiver',
  receiverPhone: '0200000002',
  receiverPhone2: '0200000003',
};

test('shows the Call Sender badge by the Super Search receiver for a flagged parcel', () => {
  const markup = renderToStaticMarkup(
    <ParcelSuperSearchCustomersCell parcel={{ ...customers, callSender: true }} />,
  );

  expect(markup).toContain('Example receiver');
  expect(markup).toContain('0200000002 / 0200000003');
  expect(markup).toContain('CS. Call the sender before this parcel is given to the receiver');
  expect(markup).toContain('>CS</span>');
});

test('omits the Call Sender badge for an unflagged parcel', () => {
  const markup = renderToStaticMarkup(
    <ParcelSuperSearchCustomersCell parcel={{ ...customers, callSender: false }} />,
  );

  expect(markup).toContain('Example receiver');
  expect(markup).not.toContain('>CS</span>');
});
