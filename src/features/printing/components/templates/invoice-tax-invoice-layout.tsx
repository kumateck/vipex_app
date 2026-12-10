import type { ComponentProps, ReactNode } from 'react';
import { BrandedQrCode } from '@/components/ui/branded-qr-code';
import { InvoiceA5Summary, InvoiceCourierCharges } from './invoice-a5-summary';
import { InvoiceA5Terms } from './invoice-a5-terms';
import { InvoiceLandscapeRollLayout } from './invoice-landscape-roll-layout';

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
  if (browserRoll) {
    return (
      <>
        <InvoiceLandscapeRollLayout
          qrValue={qrValue}
          summary={<InvoiceCourierCharges {...charges} roll />}
          termsUnderNotice={termsUnderNotice}
        >
          {children}
        </InvoiceLandscapeRollLayout>
        {termsUnderNotice ? null : <InvoiceA5Terms />}
      </>
    );
  }

  return (
    <>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 53mm',
          gap: '2.6mm',
          alignItems: 'start',
        }}
      >
        <div>{children}</div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '1.4mm',
          }}
        >
          <BrandedQrCode
            value={qrValue}
            size={300}
            variant="print"
            ariaLabel="Parcel tracking QR code"
            className="self-center overflow-hidden"
            style={{ alignSelf: 'center', width: '34mm', height: '34mm', overflow: 'hidden' }}
          />
        </div>
      </div>
      <InvoiceA5Summary {...charges} />
      {termsUnderNotice ? null : <InvoiceA5Terms />}
    </>
  );
}
