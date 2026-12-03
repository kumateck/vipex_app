import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { ReturnReceiptArtwork } from '@/features/operations/parcel/sender-returns/components/sender-return-receipt';

const receipt = {
  bookingCode: 'ACKD12345R',
  trackingCode: 'TRACK-12345',
  receiptReference: 'RT-SAMPLE123',
  senderName: 'Ama Mensah',
  senderTelephone: '0240000000',
  parcelDetails: 'Two boxes',
  companyName: 'VIPEX Company Ltd',
  sourceName: 'Kumasi',
  cashierName: 'Sample Cashier',
  collectedAt: '2026-12-03T14:17:00Z',
  principalPsw: 4000,
  returnFeePsw: 1500,
};

test('paid sender return receipts show only charges collected and the exact total', () => {
  const extra = renderToStaticMarkup(
    <ReturnReceiptArtwork receipt={{ ...receipt, principalPsw: 0 }} paper="a5" />,
  );
  expect(extra).not.toContain('To Be Paid balance');
  expect(extra).toContain('Extra return charge');
  expect(extra).toMatch(/Total cash paid:<\/span><strong[^>]*>GH₵ 15\.00/);

  const balance = renderToStaticMarkup(
    <ReturnReceiptArtwork receipt={{ ...receipt, returnFeePsw: 0 }} paper="xprinter-58mm" />,
  );
  expect(balance).not.toContain('Extra return charge');
  expect(balance).toMatch(/Total cash paid:<\/span><strong[^>]*>GH₵ 40\.00/);

  const both = renderToStaticMarkup(
    <ReturnReceiptArtwork receipt={receipt} paper="xprinter-80mm-landscape" duplicate />,
  );
  expect(both).toContain('DUPLICATE');
  expect(both).toContain('alt="Vipex logo"');
  expect(both).toContain('Parcel tracking QR code');
  expect(both).toContain('Amount in Words');
  expect(both).toContain('data-receipt-paper="xprinter-80mm-landscape"');
  expect(both).toMatch(/To Be Paid balance:<\/span><strong[^>]*>GH₵ 40\.00/);
  expect(both).toMatch(/Extra return charge:<\/span><strong[^>]*>GH₵ 15\.00/);
  expect(both).toMatch(/Total cash paid:<\/span><strong[^>]*>GH₵ 55\.00/);
});
