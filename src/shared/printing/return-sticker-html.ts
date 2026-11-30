import qrcode from 'qrcode-generator';

export type ReturnSticker = {
  returnTag: string;
  bookingCode: string;
  trackingCode: string;
  sourceBranch: string;
  currentBranch: string;
  senderName: string;
  senderPhone: string;
  parcelDetails: string;
  returnChargePsw: number;
  callSender?: boolean;
};

function escapeLabel(value: string) {
  const escaped: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  };
  return value.replace(/[&<>"']/g, (character) => escaped[character] ?? character);
}

export function buildReturnStickerHtml(input: ReturnSticker) {
  const qr = qrcode(0, 'M');
  qr.addData(input.returnTag);
  qr.make();
  const amount =
    input.returnChargePsw > 0 ? `GHS ${(input.returnChargePsw / 100).toFixed(2)}` : 'No charge';
  return `<!doctype html><html><head><meta charset="utf-8">
<style>
@page{size:90mm 92mm;margin:0}*{box-sizing:border-box}body{margin:0;color:#000;font-family:Arial,sans-serif}
main{width:90mm;height:92mm;border:.35mm solid #000;padding:3mm;display:grid;align-content:start;gap:1.4mm;overflow:hidden}
h1,h2,p{margin:0;overflow-wrap:anywhere}h1{font-size:5mm}h2{font-size:5.5mm}p{font-size:3mm}small{font-size:2.5mm}
header{display:grid;grid-template-columns:minmax(0,1fr) 25mm;gap:2mm;align-items:center}
.route{border-top:.35mm solid #000;border-bottom:.35mm solid #000;padding:1mm 0}svg{width:25mm;height:25mm}
</style></head><body><main>
<header><div><h1>RETURN TO SOURCE</h1><p><strong>${escapeLabel(input.returnTag)}</strong></p><small>Booking ${escapeLabel(input.bookingCode)}</small></div>${qr.createSvgTag({ cellSize: 2, margin: 4, scalable: true })}</header>
<section class="route"><small>RETURN TO</small><h2>${escapeLabel(input.sourceBranch)}</h2><p>From ${escapeLabel(input.currentBranch)}</p></section>
<p><strong>Original sender</strong> ${escapeLabel(input.senderName)} · ${escapeLabel(input.senderPhone)}</p>
<p><strong>Parcel</strong> ${escapeLabel(input.parcelDetails)}</p>
<p><strong>Return charge</strong> ${amount}</p>
${input.callSender ? '<p><strong>CS · Call sender</strong></p>' : ''}
</main></body></html>`;
}
