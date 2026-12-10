import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { InvoiceA5Template, InvoiceReceiptArtwork } from './invoice-a5-template';
import type { InvoiceA5TemplateProps } from './invoice-a5-template.types';

const receipt: InvoiceA5TemplateProps = {
  bookingCode: 'AS9962869W',
  issuedAtLabel: '30 Sep 2026',
  parcelDetails: 'Cloth',
  destinationBranchName: 'Kumasi',
  destinationLocationName: 'Anloga Junction',
  payerLabel: 'Sender Info',
  payerName: 'Shermin Dodd',
  payerTelephone: '0554558838',
  senderName: 'Shermin Dodd',
  senderTelephone: '0554558838',
  receiverName: 'Receiver',
  receiverTelephone: '0240000000',
  paymentModeLabel: 'Sender pays',
  totalChargeCedis: 30,
  senderPaidCedis: 30,
  receiverToPayCedis: 0,
  amountPaidCedis: 30,
  amountInWords: 'thirty Ghana cedis only',
  tax: {
    vat: 3.75,
    getfund: 0.75,
    nhil: 0.75,
    totalTax: 5.25,
    taxComponentKeys: ['VAT', 'GETFUND', 'NHIL'],
  },
  qrValue: 'https://example.com/track/AS9962869W',
  formatMoney: (amount) => `GHS ${amount.toFixed(2)}`,
};

describe('A5 receipt reprint', () => {
  test('marks duplicate and prints recorded tax components', () => {
    const html = renderToStaticMarkup(<InvoiceA5Template {...receipt} duplicate />);
    expect(html).not.toContain('<canvas');
    expect(html).toMatch(/<path d="M[^"]+" fill="#000"/);
    expect(html).toMatch(/<img src="data:image\/png;base64,[^"]+" alt="Vipex logo"/);
    expect(html).toContain('DUPLICATE');
    expect(html).toMatch(/<img src="data:image\/png;base64,[^"]+" alt="Vipex logo"/);
    expect(html).toContain('GETFUND:');
    expect(html).toContain('NHIL:');
    expect(html).toContain('VAT:');
    expect(html).toContain('GHS 24.75');
    expect(html).toContain('GHS 30.00');
  });

  test('does not mark an original receipt', () => {
    const html = renderToStaticMarkup(<InvoiceA5Template {...receipt} />);
    expect(html).not.toContain('DUPLICATE');
    expect(html).toMatch(/<img src="data:image\/png;base64,[^"]+" alt="Vipex logo"/);
  });

  test('prints recorded sender tax when component keys are absent', () => {
    const html = renderToStaticMarkup(
      <InvoiceA5Template {...receipt} tax={{ ...receipt.tax, taxComponentKeys: undefined }} />,
    );
    expect(html).toContain('GETFUND:');
    expect(html).toContain('NHIL:');
    expect(html).toContain('VAT:');
    expect(html).not.toContain('COVID:');
  });

  test('shows the logo and recorded tax on original and duplicate receiver-paid receipts', () => {
    const receiverReceipt = {
      ...receipt,
      payerLabel: 'Receiver Info',
      payerName: 'Receiver',
      senderPaidCedis: 0,
      amountPaidCedis: 30,
      receiverToPayCedis: 0,
      tax: { ...receipt.tax, taxComponentKeys: undefined },
    };
    const original = renderToStaticMarkup(<InvoiceA5Template {...receiverReceipt} />);
    const duplicate = renderToStaticMarkup(<InvoiceA5Template {...receiverReceipt} duplicate />);
    for (const html of [original, duplicate]) {
      expect(html).toContain('Receiver Info');
      expect(html).toMatch(/<img src="data:image\/png;base64,[^"]+" alt="Vipex logo"/);
      expect(html).toContain('GETFUND:');
      expect(html).toContain('NHIL:');
      expect(html).toContain('VAT:');
    }
    expect(original).not.toContain('DUPLICATE');
    expect(duplicate).toContain('DUPLICATE');
  });

  test('marks reprinted acknowledgement notes', () => {
    const html = renderToStaticMarkup(
      <InvoiceA5Template
        {...receipt}
        senderPaidCedis={0}
        amountPaidCedis={0}
        receiverToPayCedis={30}
        duplicate
      />,
    );
    expect(html).toContain('ACKNOWLEDGEMENT NOTE');
    expect(html).toContain('DUPLICATE');
  });
});

describe('sender-paid terms placement', () => {
  const term = 'Parcels not collected within two weeks';

  test.each([false, true])(
    'places the terms once beside the tax summary (duplicate: %s)',
    (duplicate) => {
      const html = renderToStaticMarkup(
        <InvoiceReceiptArtwork
          {...receipt}
          paperFormat="xprinter-80mm-landscape"
          duplicate={duplicate}
        />,
      );
      expect(html).toMatch(
        /TERMS AND CONDITIONS APPLY<\/div><div[^>]*><div[^>]*>• Parcels not collected/,
      );
      expect(html.split(term)).toHaveLength(2);
      expect(html.indexOf(term)).toBeLessThan(html.indexOf('Being: cost of courier service'));
      expect(html).toContain('data-tax-invoice-roll="true"');
      expect(html).toContain('grid-template-columns:minmax(0, 1fr) 29mm 53mm');
      expect(html).toContain('grid-area:notice');
      expect(html).toContain('data-compact-invoice-terms="true"');
      expect(html.indexOf('VAT:')).toBeLessThan(html.indexOf('data-invoice-total'));
      expect(html).toMatch(/<span>Total:<\/span><span[^>]*>GHS 30\.00<\/span>/);
    },
  );

  test.each(['a5', 'xprinter-80mm', 'xprinter-58mm'] as const)(
    'leaves sender-paid terms in the footer on %s',
    (paperFormat) => {
      const html = renderToStaticMarkup(
        <InvoiceReceiptArtwork {...receipt} paperFormat={paperFormat} />,
      );
      expect(html.indexOf(term)).toBeGreaterThan(html.indexOf('Total:'));
      expect(html.split(term)).toHaveLength(2);
      expect(html).not.toContain('data-tax-invoice-roll');
      expect(html).not.toContain('data-compact-invoice-terms');
    },
  );

  test.each([
    { payerLabel: 'Receiver Info', senderPaidCedis: 0 },
    { senderPaidCedis: 20, receiverToPayCedis: 10, amountPaidCedis: 20 },
  ])('leaves other browser-style receipts with footer terms', (payment) => {
    const html = renderToStaticMarkup(
      <InvoiceReceiptArtwork {...receipt} {...payment} paperFormat="xprinter-80mm-landscape" />,
    );
    expect(html).toMatch(/TERMS AND CONDITIONS<\/div><div[^>]*>• Parcels not collected/);
    expect(html.split(term)).toHaveLength(2);
  });
});

describe('browser-style acknowledgement terms', () => {
  const unpaid = { ...receipt, senderPaidCedis: 0, receiverToPayCedis: 80, amountPaidCedis: 0 };
  const storageTerm = 'Parcels not collected within two weeks';
  const privacyTerm = 'Information collected will be used only for the intended purpose';

  test.each([false, true])(
    'prints both terms beside the payment summary (duplicate: %s)',
    (duplicate) => {
      const html = renderToStaticMarkup(
        <InvoiceReceiptArtwork
          {...unpaid}
          paperFormat="xprinter-80mm-landscape"
          duplicate={duplicate}
        />,
      );
      expect(html).toContain('data-acknowledgement-roll="true"');
      expect(html).toMatch(
        /grid-area:notice[^>]*>[\s\S]*TERMS AND CONDITIONS APPLY[\s\S]*Parcels not collected[\s\S]*grid-area:totals/,
      );
      expect(html.split(storageTerm)).toHaveLength(2);
      expect(html.split(privacyTerm)).toHaveLength(2);
      expect(html).toContain('PAYMENT STATUS: TO BE PAID');
      expect(html).toContain('GHS 80.00');
      expect(html.includes('DUPLICATE')).toBe(duplicate);
    },
  );

  test('prints the exemption and privacy terms on the compact roll', () => {
    const html = renderToStaticMarkup(
      <InvoiceReceiptArtwork {...unpaid} paperFormat="xprinter-80mm-landscape" isChargeExempt />,
    );
    expect(html).toContain('data-compact-invoice-terms="true"');
    expect(html).toContain(
      'This parcel is exempt from all charges, including storage and delivery fees.',
    );
    expect(html).toContain(privacyTerm);
    expect(html).not.toContain(storageTerm);
  });

  test('keeps footer terms on standard A5 acknowledgements', () => {
    const html = renderToStaticMarkup(<InvoiceReceiptArtwork {...unpaid} paperFormat="a5" />);
    expect(html).not.toContain('data-acknowledgement-roll');
    expect(html.indexOf(storageTerm)).toBeGreaterThan(html.indexOf('Amount Due for payment'));
    expect(html).toContain(privacyTerm);
  });
});
