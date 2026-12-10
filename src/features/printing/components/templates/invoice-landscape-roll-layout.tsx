import type { ReactNode } from 'react';
import { BrandedQrCode } from '@/components/ui/branded-qr-code';
import { InvoiceTermsNotice } from './invoice-a5-summary';

export function InvoiceLandscapeRollLayout({
  children,
  qrValue,
  summary,
  termsUnderNotice,
  isChargeExempt,
}: {
  children: ReactNode;
  qrValue: string;
  summary: ReactNode;
  termsUnderNotice: boolean;
  isChargeExempt?: boolean;
}) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr) 29mm 53mm',
        gridTemplateAreas: '"details tracking totals" "notice notice totals"',
        columnGap: '2.6mm',
        rowGap: 0,
        alignItems: 'start',
      }}
    >
      <div style={{ gridArea: 'details', minWidth: 0 }}>{children}</div>
      <div style={{ display: 'flex', flexDirection: 'column', gridArea: 'tracking' }}>
        <BrandedQrCode
          value={qrValue}
          size={300}
          variant="print"
          ariaLabel="Parcel tracking QR code"
          style={{ alignSelf: 'center', width: '27mm', height: '27mm', overflow: 'hidden' }}
        />
      </div>
      <div style={{ gridArea: 'notice', minWidth: 0 }}>
        <InvoiceTermsNotice underNotice={termsUnderNotice} roll isChargeExempt={isChargeExempt} />
      </div>
      <div style={{ gridArea: 'totals', minWidth: 0 }}>{summary}</div>
    </div>
  );
}
