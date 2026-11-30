import { BrandedQrCode } from '@/components/ui/branded-qr-code';
import { ThermalStickerHeaderPanel } from './thermal-sticker-header-panel';
import { landscapeReceiverNameFontSize } from './thermal-sticker-font-size.utils';
import { InfoBlock, ParcelStack, SenderBlock } from './thermal-sticker-info-sections';
import { PAYMENT_DUE_NOTE } from './thermal-sticker-copy';
import { ThermalStickerCallSenderMark } from './thermal-sticker-call-sender-mark';
import type { PreparedThermalStickerTemplateProps } from './thermal-sticker-template-types';

export function ThermalStickerLandscapeTemplate({
  senderName,
  senderTelephones,
  receiverName,
  receiverTelephones,
  callSender,
  homeDeliveryRequested,
  sourceBranchName,
  destinationBranchName,
  destinationLocationName,
  parcelContent,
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
    <div
      className="bg-white text-black"
      style={{
        width: '210mm',
        height: '69mm',
        margin: '3mm 0',
        boxSizing: 'border-box',
        border: '0.35mm solid #111',
        padding: '2.4mm 3mm',
        fontFamily: 'Arial, sans-serif',
        display: 'grid',
        gridTemplateColumns: '62mm 1fr 47mm',
        gap: '2.5mm',
      }}
    >
      <ThermalStickerHeaderPanel
        duplicate={duplicate}
        printedByName={printedByName}
        issuedAtLabel={issuedAtLabel}
      />

      <main
        style={{
          minWidth: 0,
          display: 'grid',
          gridTemplateRows: '18mm 1fr',
          borderLeft: '0.25mm solid #111',
          borderRight: '0.25mm solid #111',
        }}
      >
        <ReceiverHeader
          receiverName={receiverName}
          receiverTelephones={receiverTelephones}
          callSender={callSender}
        />

        <div
          style={{
            minHeight: 0,
            display: 'grid',
            gridTemplateColumns: '32mm minmax(0, 1.15fr) minmax(0, 1fr)',
            borderTop: '0.25mm solid #111',
          }}
        >
          <InfoBlock
            label="Destination"
            primary={destinationBranchName}
            secondary={destinationLocationName}
            sourceBranchName={sourceBranchName}
          />
          <SenderBlock senderName={senderName} senderTelephones={senderTelephones} />
          <ParcelStack parcelContent={parcelContent} parcelDetails={parcelDetails} />
        </div>
      </main>

      <aside
        style={{
          display: 'grid',
          gridTemplateRows: 'auto 1fr',
          alignItems: 'start',
          justifyItems: 'center',
          minWidth: 0,
          gap: '2mm',
        }}
      >
        <div
          style={{
            alignSelf: 'stretch',
            border: '0.3mm solid #111',
            fontWeight: 800,
            fontSize: hasToBePaid ? '3.8mm' : '5.2mm',
            lineHeight: 1,
            display: 'grid',
            placeItems: 'center',
            textAlign: 'center',
            padding: '1.5mm 1mm',
            minHeight: hasToBePaid ? '19mm' : '11mm',
          }}
        >
          <div>
            <div>{statusLabel}</div>
            {homeDeliveryRequested ? (
              <strong style={{ display: 'block', marginTop: '0.8mm', fontSize: '3.5mm' }}>
                HOME DELIVERY
              </strong>
            ) : null}
            {statusAmountLabel ? (
              <div style={{ marginTop: '0.8mm', fontSize: '4.7mm' }}>{statusAmountLabel}</div>
            ) : null}
            {hasToBePaid ? (
              <div style={{ marginTop: '0.6mm', fontSize: '1.7mm', fontWeight: 700 }}>
                {PAYMENT_DUE_NOTE}
              </div>
            ) : null}
          </div>
        </div>
        <div
          style={{
            alignSelf: 'center',
            display: 'grid',
            placeItems: 'center',
            minWidth: 0,
            width: '100%',
          }}
        >
          <BrandedQrCode
            value={qrValue}
            size={220}
            variant="print"
            ariaLabel="Parcel tracking QR code"
            className="justify-self-end"
            style={{ width: '28mm', height: '28mm', backgroundColor: '#ffffff' }}
          />
        </div>
      </aside>
    </div>
  );
}

function ReceiverHeader({
  receiverName,
  receiverTelephones,
  callSender,
}: {
  receiverName: string;
  receiverTelephones: string;
  callSender?: boolean;
}) {
  const receiverNameFontSize = landscapeReceiverNameFontSize(receiverName);

  return (
    <header
      style={{
        position: 'relative',
        minWidth: 0,
        display: 'grid',
        gridTemplateRows: 'auto minmax(0, 1fr) auto',
        padding: '0.6mm 2mm',
        textAlign: 'center',
        overflow: 'hidden',
      }}
    >
      {callSender ? <ThermalStickerCallSenderMark /> : null}
      <div style={{ fontSize: '3mm', fontWeight: 700, textTransform: 'uppercase', lineHeight: 1 }}>
        Receiver
      </div>
      <div
        style={{
          minHeight: 0,
          minWidth: 0,
          display: 'grid',
          placeItems: 'center',
          overflow: 'hidden',
          fontSize: receiverNameFontSize,
          paddingInline: callSender ? '12mm' : undefined,
          fontWeight: 800,
          lineHeight: 0.95,
          overflowWrap: 'anywhere',
        }}
      >
        {receiverName}
      </div>
      <div
        style={{
          minWidth: 0,
          marginTop: '0.5mm',
          fontSize: '4.6mm',
          fontWeight: 900,
          lineHeight: 1,
          overflowWrap: 'anywhere',
        }}
      >
        {receiverTelephones}
      </div>
    </header>
  );
}
