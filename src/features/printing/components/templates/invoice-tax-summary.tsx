import type { CSSProperties } from 'react';

type InvoiceTaxSummaryProps = {
  formatMoney: (amount: number) => string;
  isToBePaidReceipt: boolean;
  priceBeforeTax: number;
  storageChargeCedis?: number;
  taxRows: Array<{ label: string; value: number }>;
  totalPaid: number;
  compact?: boolean;
};

export function InvoiceTaxSummary({
  formatMoney,
  isToBePaidReceipt,
  priceBeforeTax,
  storageChargeCedis = 0,
  taxRows,
  totalPaid,
  compact = false,
}: InvoiceTaxSummaryProps) {
  const amountRow: CSSProperties = {
    display: 'grid',
    gridTemplateColumns: compact ? 'minmax(0, 1fr) auto' : '1fr auto',
    columnGap: compact ? '2mm' : '8.5mm',
  };
  return (
    <div
      style={{
        border: '0.28mm solid #111',
        padding: '1.2mm 1.6mm',
        fontSize: compact ? '4.6mm' : '5.2mm',
        boxSizing: compact ? 'border-box' : undefined,
        width: '100%',
        alignSelf: 'stretch',
      }}
    >
      <div style={amountRow}>
        <span>Price:</span>
        <span style={{ whiteSpace: 'nowrap' }}>{formatMoney(priceBeforeTax)}</span>
      </div>
      {storageChargeCedis > 0 && (
        <div style={amountRow}>
          <span>Ageing storage (included):</span>
          <span style={{ whiteSpace: 'nowrap' }}>{formatMoney(storageChargeCedis)}</span>
        </div>
      )}
      {taxRows.map((row) => (
        <div key={row.label} style={amountRow}>
          <span>{row.label}:</span>
          <span style={{ whiteSpace: 'nowrap' }}>{formatMoney(row.value)}</span>
        </div>
      ))}
      <div
        data-invoice-total
        style={{
          ...amountRow,
          borderTop: '0.2mm solid #333',
          marginTop: '0.55mm',
          paddingTop: '0.55mm',
          fontWeight: 700,
        }}
      >
        <span>{isToBePaidReceipt ? 'To Be Paid:' : 'Total:'}</span>
        <span style={{ whiteSpace: 'nowrap' }}>{formatMoney(totalPaid)}</span>
      </div>
    </div>
  );
}
