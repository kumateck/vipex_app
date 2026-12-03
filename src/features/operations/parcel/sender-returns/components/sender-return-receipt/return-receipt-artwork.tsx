import { BrandedQrCode } from '@/components/ui/branded-qr-code';
import { InvoiceA5Header } from '@/features/printing/components/templates/invoice-a5-header';
import {
  ReceiptRollAmount,
  ReceiptRollField,
  ReceiptRollShell,
} from '@/features/printing/components/templates/receipt-roll-shell';
import { isVerticalReceiptPaper, type ReceiptPaperFormat } from '@/shared/printing/receipt-paper';
import type { SenderReturnReceipt } from '@/shared/shipments/sender-return';
import { formatMoney, toAmountWords } from '../../../components/parcel-receipt-formatters';
import { buildParcelTrackingUrl } from '../../../utils/tracking-url';

const time = new Intl.DateTimeFormat('en-GH', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Africa/Accra',
});

function ReturnReceiptAmounts({ receipt }: { receipt: SenderReturnReceipt }) {
  return (
    <div style={{ border: '0.28mm solid #111', padding: '1.4mm 1.6mm', breakInside: 'avoid' }}>
      {receipt.principalPsw > 0 ? (
        <ReceiptRollAmount
          label="To Be Paid balance"
          value={formatMoney(receipt.principalPsw / 100)}
        />
      ) : null}
      {receipt.returnFeePsw > 0 ? (
        <ReceiptRollAmount
          label="Extra return charge"
          value={formatMoney(receipt.returnFeePsw / 100)}
        />
      ) : null}
      <div
        data-return-receipt-total
        style={{
          borderTop: '0.25mm solid #111',
          paddingTop: '0.8mm',
          marginTop: '0.8mm',
          fontWeight: 700,
        }}
      >
        <ReceiptRollAmount
          label="Total cash paid"
          value={formatMoney((receipt.principalPsw + receipt.returnFeePsw) / 100)}
        />
      </div>
    </div>
  );
}

export function ReturnReceiptArtwork({
  receipt,
  paper,
  duplicate = false,
}: {
  receipt: SenderReturnReceipt;
  paper: ReceiptPaperFormat;
  duplicate?: boolean;
}) {
  const header = {
    title: 'Return Receipt' as const,
    companyName: receipt.companyName.toUpperCase(),
    cashierName: receipt.cashierName,
    issuedAtLabel: time.format(new Date(receipt.collectedAt)),
    duplicate,
  };
  const words = toAmountWords((receipt.principalPsw + receipt.returnFeePsw) / 100);
  const qrValue = buildParcelTrackingUrl(receipt.trackingCode);
  const senderLine = [receipt.senderName, receipt.senderTelephone].filter(Boolean).join(' · ');

  if (isVerticalReceiptPaper(paper)) {
    return (
      <ReceiptRollShell {...header} paperFormat={paper} qrValue={qrValue} showTerms={false}>
        <ReceiptRollField label="Code No" value={receipt.bookingCode} />
        <ReceiptRollField label="Sender" value={senderLine} />
        <ReceiptRollField label="Parcel details" value={receipt.parcelDetails} />
        <ReceiptRollField label="Return branch" value={receipt.sourceName} />
        <ReceiptRollField label="Return reference" value={receipt.receiptReference} />
        <ReceiptRollField label="Amount in Words" value={words} />
        <ReturnReceiptAmounts receipt={receipt} />
      </ReceiptRollShell>
    );
  }

  const roll = paper === 'xprinter-80mm-landscape';
  return (
    <div
      className="invoice-a5-root bg-white text-black"
      data-receipt-paper={paper}
      style={{
        width: '198mm',
        boxSizing: 'border-box',
        border: '0.35mm solid #111',
        padding: '2.6mm 3.2mm',
        fontFamily: 'Arial, sans-serif',
        fontSize: '3.6mm',
        lineHeight: 1.14,
        color: 'black',
        background: 'white',
        overflowWrap: 'anywhere',
      }}
    >
      <InvoiceA5Header {...header} />
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) 29mm minmax(54mm, 0.65fr)',
          gap: '2.6mm',
          alignItems: 'start',
        }}
      >
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
          <div style={{ borderRight: '0.24mm solid #111', paddingRight: '1.2mm' }}>
            <strong>Sender Info</strong>
            <div style={{ fontSize: '5mm', fontWeight: 700 }}>{receipt.senderName}</div>
            {receipt.senderTelephone ? <div>{receipt.senderTelephone}</div> : null}
          </div>
          <div style={{ paddingLeft: '1.2mm' }}>
            <strong>Amount in Words</strong>
            <div>{words}</div>
          </div>
          <div
            style={{
              gridColumn: '1 / -1',
              borderTop: '0.24mm solid #111',
              marginTop: '1.4mm',
              paddingTop: '1.2mm',
            }}
          >
            <ReceiptRollField label="Code No" value={receipt.bookingCode} />
            <ReceiptRollField label="Parcel details" value={receipt.parcelDetails} />
            <ReceiptRollField label="Return branch" value={receipt.sourceName} />
            <ReceiptRollField label="Return reference" value={receipt.receiptReference} />
          </div>
        </div>
        <BrandedQrCode
          value={qrValue}
          size={300}
          variant="print"
          ariaLabel="Parcel tracking QR code"
          style={{ width: '27mm', height: '27mm', justifySelf: 'center' }}
        />
        <div style={{ fontSize: roll ? '3.75mm' : '4.2mm' }}>
          <div style={{ textAlign: 'center', fontWeight: 700, marginBottom: '0.7mm' }}>
            Payment collected
          </div>
          <ReturnReceiptAmounts receipt={receipt} />
        </div>
      </div>
    </div>
  );
}
