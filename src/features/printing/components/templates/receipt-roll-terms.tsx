import { RECEIPT_TERMS } from './receipt-terms-copy';

export function ReceiptRollTerms({ isChargeExempt }: { isChargeExempt?: boolean }) {
  const storageNote = isChargeExempt
    ? 'This parcel is exempt from all charges, including storage and delivery fees.'
    : RECEIPT_TERMS[0];

  return (
    <section
      aria-label="Terms and conditions"
      style={{ borderTop: '0.3mm solid #111', paddingTop: '1.5mm', breakInside: 'avoid' }}
    >
      <div style={{ fontWeight: 800 }}>TERMS AND CONDITIONS</div>
      <div data-pos-disclaimer style={{ fontSize: '2.9mm', lineHeight: 1.25 }}>
        <div>{storageNote}</div>
        <div style={{ marginTop: '0.8mm' }}>{RECEIPT_TERMS[1]}</div>
      </div>
    </section>
  );
}
