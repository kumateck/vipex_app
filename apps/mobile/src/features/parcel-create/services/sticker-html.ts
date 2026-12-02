import {
  buildPrintQrPath,
  PORTRAIT_STICKER_SIZE_MM,
  PORTRAIT_STICKER_STYLES,
  portraitStickerContactSize,
  portraitStickerDescriptionSize,
  portraitStickerDestinationSize,
  portraitStickerPhoneClassName,
  portraitStickerPhoneLines,
  portraitStickerReceiverNameSize,
  resolveStickerPayment,
  STICKER_COMPLAINTS_LINE,
  STICKER_PAYMENT_DUE_NOTE,
  type StickerPaymentStatus,
} from '@/shared/printing';
import stickerLogo from './sticker-logo-data-uri.json';

export type MobileSticker = {
  bookingCode: string;
  trackingCode: string;
  senderName: string;
  senderPhone: string;
  receiverName: string;
  receiverPhone: string;
  destinationBranch: string;
  destinationLocation: string;
  parcelDetails: string;
  amountCedis: number;
  callSender?: boolean;
  homeDeliveryRequested?: boolean;
  sourceBranch?: string | null;
  paymentStatusLabel?: StickerPaymentStatus;
  copies: number;
  duplicate?: boolean;
  printedByName?: string | null;
  issuedAtLabel?: string | null;
};

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[character] ?? character,
  );
}

function trackingQr(trackingCode: string) {
  const trackingUrl = `https://vipexparcel.com/tracking/${encodeURIComponent(trackingCode)}`;
  const { path, viewBox } = buildPrintQrPath(trackingUrl, 180, 29);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="100%" height="100%"
    role="img" aria-label="Parcel tracking QR code" style="display:block">
    <path d="${path}" fill="#000" shape-rendering="crispEdges"/>
  </svg>`;
}

function display(value?: string | null) {
  return escapeHtml(value?.trim() || '-');
}

function contact(label: 'Receiver' | 'Sender', name: string, phones: string, callSender = false) {
  const isReceiver = label === 'Receiver';
  const nameSize = isReceiver
    ? portraitStickerReceiverNameSize(name)
    : portraitStickerContactSize(name);
  const numbers = portraitStickerPhoneLines(phones)
    .map((number) => {
      const className = portraitStickerPhoneClassName(number);
      return `<div${className ? ` class="${className}"` : ''}>${escapeHtml(number)}</div>`;
    })
    .join('');
  return `<div${isReceiver ? ' class="vpx-sticker-receiver"' : ''}>
    <div class="vpx-sticker-contact-heading">
      <span class="vpx-sticker-label">${label}</span>
      ${callSender ? '<span class="vpx-sticker-cs">CS</span>' : ''}
    </div>
    <div class="vpx-sticker-name" style="font-size:${nameSize}">${display(name)}</div>
    <div class="vpx-sticker-phones">${numbers}</div>
  </div>`;
}

export function buildMobileStickerHtml(sticker: MobileSticker) {
  const { copies } = sticker;
  if (!Number.isSafeInteger(copies) || copies < 1)
    throw new Error('Sticker copies must be a positive whole number');

  const { hasToBePaid, statusLabel } = resolveStickerPayment(
    sticker.amountCedis,
    sticker.paymentStatusLabel,
  );
  const cashierSize =
    (sticker.printedByName?.trim().length ?? 0) > 28 ? ' style="font-size:1.7mm"' : '';
  const page = `<div class="portrait-parcel-sticker">
    <header class="vpx-sticker-header">
      <div>
        <div class="vpx-sticker-brand">
          <img class="vpx-sticker-logo" src="${stickerLogo.dataUri}" alt="Vipex logo">
          <div class="vpx-sticker-wordmark" aria-label="Vipex Parcel">VIP<sub>EX</sub> PARCEL</div>
        </div>
        <div class="vpx-sticker-metadata">
          <div>${STICKER_COMPLAINTS_LINE}</div>
          <div class="vpx-sticker-cashier"${cashierSize}>Cashier: ${display(sticker.printedByName)}</div>
          <div>Date: ${display(sticker.issuedAtLabel)}</div>
          ${sticker.duplicate ? '<strong>DUPLICATE</strong>' : ''}
        </div>
      </div>
      <div class="vpx-sticker-qr">${trackingQr(sticker.trackingCode)}</div>
    </header>
    <section class="vpx-sticker-route">
      <div>
        <div class="vpx-sticker-label">Destination</div>
        <div class="vpx-sticker-destination" style="font-size:${portraitStickerDestinationSize(sticker.destinationBranch)}">${display(sticker.destinationBranch)}</div>
      </div>
      <div>
        <div class="vpx-sticker-label">Location</div>
        <div class="vpx-sticker-location">${display(sticker.destinationLocation)}</div>
      </div>
      ${
        sticker.sourceBranch?.trim()
          ? `<div class="vpx-sticker-source">
        <div class="vpx-sticker-label">Source branch</div>
        <div class="vpx-sticker-source-value">${display(sticker.sourceBranch)}</div>
      </div>`
          : ''
      }
    </section>
    <section class="vpx-sticker-payment">
      <div class="vpx-sticker-payment-state">
        <div>${statusLabel}</div>
        ${sticker.homeDeliveryRequested ? '<div class="vpx-sticker-home-delivery">HOME DELIVERY</div>' : ''}
      </div>
      ${
        hasToBePaid
          ? `<div class="vpx-sticker-amount">GHS ${sticker.amountCedis.toFixed(2)}</div>
      <div class="vpx-sticker-note">${STICKER_PAYMENT_DUE_NOTE}</div>`
          : ''
      }
    </section>
    ${contact('Receiver', sticker.receiverName, sticker.receiverPhone, sticker.callSender)}
    <section class="vpx-sticker-footer">
      <div class="vpx-sticker-details">
        <div class="vpx-sticker-label">Parcel Details</div>
        <div class="vpx-sticker-description" style="font-size:${portraitStickerDescriptionSize(sticker.parcelDetails)}">${display(sticker.parcelDetails)}</div>
      </div>
      ${contact('Sender', sticker.senderName, sticker.senderPhone)}
    </section>
  </div>`;

  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
    @page { size: ${PORTRAIT_STICKER_SIZE_MM}mm ${PORTRAIT_STICKER_SIZE_MM}mm; margin: 0; }
    body { margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .portrait-parcel-sticker:not(:last-child) { page-break-after: always; }
    ${PORTRAIT_STICKER_STYLES}
  </style></head><body>${page.repeat(copies)}</body></html>`;
}
