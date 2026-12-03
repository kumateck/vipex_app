import type { ComponentProps, ReactNode } from 'react';
import { BrandedQrCode } from '@/components/ui/branded-qr-code';
import { InvoiceA5Summary, InvoiceCourierCharges, InvoiceTermsNotice } from './invoice-a5-summary';
import { InvoiceA5Terms } from './invoice-a5-terms';

type InvoiceTaxInvoiceLayoutProps = {
  children: ReactNode;
  charges: ComponentProps<typeof InvoiceA5Summary>;
  qrValue: string;
  browserRoll: boolean;
  termsUnderNotice: boolean;
};

export function InvoiceTaxInvoiceLayout({
  children,
  charges,
  qrValue,
  browserRoll,
  termsUnderNotice,
}: InvoiceTaxInvoiceLayoutProps) {
  const qrSize = browserRoll ? '27mm' : '34mm';
  return (
    <>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: browserRoll ? 'minmax(0, 1fr) 29mm 53mm' : '1fr 53mm',
          gridTemplateAreas: browserRoll
            ? '"details tracking totals" "notice notice totals"'
            : undefined,
          gap: '2.6mm',
          rowGap: browserRoll ? 0 : undefined,
          alignItems: 'start',
        }}
      >
        <div style={browserRoll ? { gridArea: 'details' } : undefined}>{children}</div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '1.4mm',
            gridArea: browserRoll ? 'tracking' : undefined,
          }}
        >
          <BrandedQrCode
            value={qrValue}
            size={300}
            variant="print"
            ariaLabel="Parcel tracking QR code"
            className="self-center overflow-hidden"
            style={{ alignSelf: 'center', width: qrSize, height: qrSize, overflow: 'hidden' }}
          />
        </div>
        {browserRoll ? (
          <>
            <div style={{ gridArea: 'notice', minWidth: 0 }}>
              <InvoiceTermsNotice underNotice={termsUnderNotice} roll />
            </div>
            <div style={{ gridArea: 'totals', minWidth: 0 }}>
              <InvoiceCourierCharges {...charges} roll />
            </div>
          </>
        ) : null}
      </div>
      {browserRoll ? null : <InvoiceA5Summary {...charges} />}
      {termsUnderNotice ? null : <InvoiceA5Terms />}
    </>
  );
}
