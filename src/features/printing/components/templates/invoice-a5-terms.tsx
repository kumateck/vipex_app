import { RECEIPT_TERMS } from './receipt-terms-copy';

export function InvoiceA5Terms({ isChargeExempt = false }: { isChargeExempt?: boolean } = {}) {
  const terms = isChargeExempt
    ? [
        'This parcel is exempt from all charges, including storage and delivery fees.',
        RECEIPT_TERMS[1],
      ]
    : RECEIPT_TERMS;
  return (
    <div
      style={{
        borderTop: '0.28mm solid #111',
        marginTop: '1.1mm',
        paddingTop: '1mm',
        fontSize: '2.7mm',
        lineHeight: 1.2,
      }}
    >
      <div style={{ fontWeight: 700 }}>TERMS AND CONDITIONS</div>
      {terms.map((term) => (
        <div key={term} style={{ marginTop: '0.4mm' }}>
          • {term}
        </div>
      ))}
    </div>
  );
}
