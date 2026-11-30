import { resolveStickerPayment } from '@/shared/printing';
import { ThermalStickerLandscapeTemplate } from './thermal-sticker-landscape-template';
import { ThermalStickerPortraitTemplate } from './thermal-sticker-portrait-template';
import type { ThermalStickerTemplateProps } from './thermal-sticker-template-types';
import { formatTelephones } from './thermal-sticker-template-utils';

export function ThermalStickerTemplate(props: ThermalStickerTemplateProps) {
  const {
    issuedAtLabel,
    duplicate,
    printedByName,
    printedByBranchName,
    printedByLocationName,
    parcelDetails,
    parcelContent,
    senderName,
    senderTelephone,
    senderTelephone2,
    receiverName,
    receiverTelephone,
    receiverTelephone2,
    callSender,
    homeDeliveryRequested,
    sourceBranchName,
    destinationBranchName,
    destinationLocationName,
    toBePaidCedis,
    qrValue,
    formatMoney,
    orientation = 'portrait',
  } = props;
  const { hasToBePaid, statusLabel } = resolveStickerPayment(
    toBePaidCedis,
    props.paymentStatusLabel,
  );
  const statusAmountLabel = hasToBePaid ? formatMoney(toBePaidCedis ?? 0) : undefined;
  const senderTelephones = formatTelephones(senderTelephone, senderTelephone2);
  const receiverTelephones = formatTelephones(receiverTelephone, receiverTelephone2);
  const templateProps = {
    issuedAtLabel,
    duplicate,
    printedByName,
    printedByBranchName,
    printedByLocationName,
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
    statusAmountLabel,
    hasToBePaid,
    qrValue,
  };

  if (orientation === 'portrait') {
    return <ThermalStickerPortraitTemplate {...templateProps} />;
  }

  return <ThermalStickerLandscapeTemplate {...templateProps} />;
}
