import { BrandedQrCode } from '@/components/ui/branded-qr-code';
import { PRINT_LOGO_DATA_URI } from '@/shared/printing/print-logo';
import {
  PORTRAIT_STICKER_STYLES,
  portraitStickerDescriptionSize,
  STICKER_COMPLAINTS_LINE,
  STICKER_PAYMENT_DUE_NOTE,
} from '@/shared/printing';
import { PortraitStickerContact, PortraitStickerRoute } from './thermal-sticker-portrait-sections';
import type { PreparedThermalStickerTemplateProps } from './thermal-sticker-template-types';

const portraitStickerStyles = <style>{PORTRAIT_STICKER_STYLES}</style>;

export function ThermalStickerPortraitTemplate({
  senderName,
  senderTelephones,
  receiverName,
  receiverTelephones,
  callSender,
  homeDeliveryRequested,
  sourceBranchName,
  destinationBranchName,
  destinationLocationName,
  parcelDetails,
  statusLabel,
  duplicate,
  printedByName,
  issuedAtLabel,
  statusAmountLabel,
  hasToBePaid,
  qrValue,
}: PreparedThermalStickerTemplateProps) {
  return (
    <div className="portrait-parcel-sticker">
      {portraitStickerStyles}
      <header className="vpx-sticker-header">
        <div data-sticker-brand>
          <div className="vpx-sticker-brand">
            <img className="vpx-sticker-logo" src={PRINT_LOGO_DATA_URI} alt="Vipex logo" />
            <div className="vpx-sticker-wordmark" aria-label="Vipex Parcel">
              VIP<sub>EX</sub> PARCEL
            </div>
          </div>
          <div className="vpx-sticker-metadata" data-sticker-print-details>
            <div>{STICKER_COMPLAINTS_LINE}</div>
            <div
              className="vpx-sticker-cashier"
              style={{ fontSize: (printedByName?.trim().length ?? 0) > 28 ? '1.7mm' : undefined }}
            >
              Cashier: {printedByName?.trim() || '-'}
            </div>
            <div>Date: {issuedAtLabel?.trim() || '-'}</div>
            {duplicate ? <strong>DUPLICATE</strong> : null}
          </div>
        </div>
        <BrandedQrCode
          value={qrValue}
          size={180}
          variant="print"
          ariaLabel="Parcel tracking QR code"
          className="vpx-sticker-qr"
          style={{ width: '21mm', height: '21mm' }}
        />
      </header>
      <PortraitStickerRoute
        destination={destinationBranchName}
        location={destinationLocationName}
        source={sourceBranchName}
      />
      <section className="vpx-sticker-payment">
        <div className="vpx-sticker-payment-state">
          <div>{statusLabel}</div>
          {homeDeliveryRequested ? (
            <div className="vpx-sticker-home-delivery">HOME DELIVERY</div>
          ) : null}
        </div>
        {statusAmountLabel ? <div className="vpx-sticker-amount">{statusAmountLabel}</div> : null}
        {hasToBePaid ? <div className="vpx-sticker-note">{STICKER_PAYMENT_DUE_NOTE}</div> : null}
      </section>
      <section className="vpx-sticker-contacts">
        <PortraitStickerContact
          label="Receiver"
          name={receiverName}
          telephones={receiverTelephones}
          callSender={callSender}
        />
        <PortraitStickerContact label="Sender" name={senderName} telephones={senderTelephones} />
      </section>
      <section className="vpx-sticker-details">
        <div className="vpx-sticker-label">Parcel Details</div>
        <div
          className="vpx-sticker-description"
          style={{ fontSize: portraitStickerDescriptionSize(parcelDetails) }}
        >
          {parcelDetails?.trim() || '-'}
        </div>
      </section>
    </div>
  );
}
