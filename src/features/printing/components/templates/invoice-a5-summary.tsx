import { InvoiceA5Terms } from './invoice-a5-terms';
import { InvoiceTaxSummary } from './invoice-tax-summary';
import type { ComponentProps } from 'react';

export function InvoiceTermsNotice({
  underNotice,
  roll = false,
  isChargeExempt,
}: {
  underNotice: boolean;
  roll?: boolean;
  isChargeExempt?: boolean;
}) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: underNotice ? 'column' : undefined,
        alignItems: underNotice ? 'stretch' : 'center',
        justifyContent: underNotice ? 'center' : 'flex-start',
        minWidth: underNotice ? 0 : undefined,
        paddingLeft: roll ? undefined : '5mm',
        borderTop: roll ? '0.28mm solid #111' : undefined,
        paddingTop: roll ? '1.4mm' : undefined,
      }}
    >
      <div
        style={{
          fontSize: roll ? '3.9mm' : '4.8mm',
          letterSpacing: '0.01em',
          whiteSpace: roll ? undefined : 'nowrap',
        }}
      >
        TERMS AND CONDITIONS APPLY
      </div>
      {underNotice ? (
        <InvoiceA5Terms underNotice compact={roll} isChargeExempt={isChargeExempt} />
      ) : null}
    </div>
  );
}

export function InvoiceCourierCharges({
  roll = false,
  ...charges
}: Omit<ComponentProps<typeof InvoiceTaxSummary>, 'isToBePaidReceipt' | 'compact'> & {
  roll?: boolean;
}) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        minWidth: roll ? 0 : undefined,
      }}
    >
      <div
        style={{
          textAlign: 'center',
          fontWeight: 700,
          fontSize: roll ? '3.25mm' : '4.2mm',
          lineHeight: 1.1,
          whiteSpace: roll ? undefined : 'nowrap',
          padding: roll ? '0.4mm 0 1mm' : '1.2mm 0 1mm',
        }}
      >
        Being: cost of courier service
      </div>
      <InvoiceTaxSummary {...charges} isToBePaidReceipt={false} compact={roll} />
    </div>
  );
}

export function InvoiceA5Summary({
  formatMoney,
  priceBeforeTax,
  storageChargeCedis,
  taxRows,
  totalPaid,
}: {
  formatMoney: (amount: number) => string;
  priceBeforeTax: number;
  storageChargeCedis: number;
  taxRows: Array<{ label: string; value: number }>;
  totalPaid: number;
}) {
  return (
    <div style={{ borderTop: '0.28mm solid #111', paddingTop: '1.1mm' }}>
      <div
        style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2.6mm', height: '100%' }}
      >
        <InvoiceTermsNotice underNotice={false} />
        <InvoiceCourierCharges
          {...{ formatMoney, priceBeforeTax, storageChargeCedis, taxRows, totalPaid }}
        />
      </div>
    </div>
  );
}
