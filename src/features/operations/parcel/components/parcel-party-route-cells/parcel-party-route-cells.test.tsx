import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { ParcelContentCell, ParcelCustomerCell, ParcelRouteCell } from '.';

function text(markup: string) {
  return markup
    .replace(/<\/(dt|dd|div)>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

describe('grouped parcel cells (main value and muted lines)', () => {
  test('customer: receiver and telephone, then sender and telephone', () => {
    const markup = renderToStaticMarkup(
      <ParcelCustomerCell
        parcel={{
          receiverName: 'Ama Mensah',
          receiverPhone: '0241111111',
          receiverPhone2: '0242222222',
          senderName: 'Kofi Boateng',
          senderPhone: '0203333333',
        }}
      />,
    );
    expect(markup).toContain('data-slot="two-line-cell"');
    expect(text(markup)).toBe(
      'Receiver: Ama Mensah Receiver telephone: 0241111111 / 0242222222 Sender: Kofi Boateng · 0203333333',
    );
  });

  test('customer: missing values show "-", and the sender can be hidden', () => {
    const markup = renderToStaticMarkup(
      <ParcelCustomerCell parcel={{ receiverName: null }} showSender={false} />,
    );
    expect(text(markup)).toBe('Receiver: - Receiver telephone: -');
  });

  test('customer: home delivery is opt-in', () => {
    const parcel = { receiverName: 'Ama', homeDeliveryRequested: true };
    expect(renderToStaticMarkup(<ParcelCustomerCell parcel={parcel} />)).not.toContain(
      'Home delivery',
    );
    expect(renderToStaticMarkup(<ParcelCustomerCell parcel={parcel} showHomeDelivery />)).toContain(
      'Home delivery',
    );
  });

  test('route: source and location, then destination and pickup location', () => {
    const markup = renderToStaticMarkup(
      <ParcelRouteCell
        parcel={{
          sourceName: 'Asafo',
          sourceLocationName: 'Main Office',
          destinationName: 'Circle',
          pickupLocationName: 'Anloga Junction',
          receivingOfficeName: 'Office 3',
        }}
      />,
    );
    expect(text(markup)).toBe(
      'From Asafo → to Circle Locations: Main Office → to Anloga Junction → Office 3',
    );
  });

  test('parcel: details then content', () => {
    const markup = renderToStaticMarkup(
      <ParcelContentCell parcel={{ parcelDetails: '1 box', parcelContent: 'Shoes' }} />,
    );
    expect(text(markup)).toBe('Details: 1 box Content: Shoes');
    expect(markup).toContain('text-muted-foreground');
  });
});
