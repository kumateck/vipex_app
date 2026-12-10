import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { ParcelPaymentTabs } from './parcel-payment-tabs';

const tabs = (senderPaid: boolean | undefined) =>
  renderToStaticMarkup(
    <ParcelPaymentTabs senderPaid={senderPaid} onChange={() => {}}>
      rows
    </ParcelPaymentTabs>,
  );

const selected = (html: string) => html.match(/aria-selected="true"[^>]*>([^<]+)</)?.[1];

describe('ParcelPaymentTabs', () => {
  test('offers All, Paid and To Be Paid in that order', () => {
    const labels = [...tabs(undefined).matchAll(/role="tab"[^>]*>([^<]+)</g)].map((m) => m[1]);
    expect(labels).toEqual(['All', 'Paid', 'To Be Paid']);
  });

  test('selects All when no payment filter is set', () => {
    expect(selected(tabs(undefined))).toBe('All');
    expect(selected(tabs(true))).toBe('Paid');
    expect(selected(tabs(false))).toBe('To Be Paid');
  });
});
