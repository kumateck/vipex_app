// Embedded with the sticker so the browser, desktop and mobile print documents can stand alone.
export const PORTRAIT_STICKER_STYLES = `
.portrait-parcel-sticker {
  box-sizing: border-box; width: 90mm; height: 92mm; padding: 5.5mm;
  display: grid; grid-template-rows: 21mm 15mm 7.6mm 16.2mm 21.2mm;
  background: #fff; color: #111; font: 400 3mm/1.1 Arial, sans-serif;
  text-align: left; break-inside: avoid;
}
.portrait-parcel-sticker *, .portrait-parcel-sticker *::before { box-sizing: border-box; }
.vpx-sticker-header {
  display: grid; grid-template-columns: minmax(0, 1fr) 21mm; align-items: start; gap: 2mm;
}
.vpx-sticker-brand { display: flex; align-items: center; gap: 1.5mm; margin-bottom: .65mm; }
.vpx-sticker-logo { display: block; width: 8mm; height: 8mm; object-fit: contain; filter: grayscale(1); }
.vpx-sticker-wordmark { font-size: 5.3mm; font-weight: 900; white-space: nowrap; line-height: 1; }
.vpx-sticker-wordmark sub { position: relative; top: .55mm; font-size: 1.8mm; vertical-align: baseline; }
.vpx-sticker-metadata { font-size: 2mm; line-height: 2.6mm; }
.vpx-sticker-cashier { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.vpx-sticker-qr { width: 21mm; height: 21mm; background: #fff; }

.vpx-sticker-route, .vpx-sticker-payment, .vpx-sticker-contacts, .vpx-sticker-details {
  border-top: .27mm solid #111; min-width: 0; min-height: 0;
}
.vpx-sticker-route {
  display: grid; grid-template-columns: 28mm minmax(0, 1fr) 17.4mm;
  align-items: center; gap: 2mm;
}
.vpx-sticker-route > *, .vpx-sticker-contacts > * { min-width: 0; }
.vpx-sticker-label {
  display: block; font-size: 2mm; line-height: 2.2mm; font-weight: 700; text-transform: uppercase;
}
.vpx-sticker-destination, .vpx-sticker-location, .vpx-sticker-source-value, .vpx-sticker-name {
  display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2;
  overflow: hidden; overflow-wrap: anywhere; font-weight: 700;
}
.vpx-sticker-destination { margin-top: .55mm; line-height: 1.02; }
.vpx-sticker-location {
  margin-top: .55mm; font-size: 2.55mm; line-height: 2.55mm; -webkit-line-clamp: 4;
}
.vpx-sticker-source { padding-left: 2mm; border-left: .2mm solid #111; }
.vpx-sticker-source .vpx-sticker-label { font-size: 1.7mm; white-space: nowrap; }
.vpx-sticker-source-value { margin-top: .55mm; font-size: 2.9mm; }

.vpx-sticker-payment { display: flex; align-items: center; gap: 2mm; }
.vpx-sticker-payment-state { flex: 1 1 auto; font-size: 3.8mm; line-height: 1; font-weight: 900; }
.vpx-sticker-home-delivery { margin-top: .45mm; font-size: 1.9mm; line-height: 1.05; font-weight: 900; }
.vpx-sticker-amount { flex: 0 0 auto; font-size: 3.4mm; font-weight: 900; }
.vpx-sticker-note { flex: 0 0 22mm; font-size: 1.6mm; line-height: 1.12; font-weight: 700; }

.vpx-sticker-contacts {
  display: grid; grid-template-columns: 1.08fr .92fr; gap: 2.4mm; padding: .75mm 0;
}
.vpx-sticker-contacts > :nth-child(2) { padding-left: 2.4mm; border-left: .2mm solid #111; }
.vpx-sticker-contact-heading { display: flex; align-items: center; justify-content: space-between; height: 2.7mm; gap: 1mm; }
.vpx-sticker-cs { border: .25mm solid #111; padding: .13mm .55mm; font-size: 1.95mm; font-weight: 900; }
.vpx-sticker-name { margin-top: .25mm; line-height: 1.03; }
.vpx-sticker-phones { margin-top: .25mm; font-size: 2.5mm; line-height: 2.6mm; font-weight: 700; }
.vpx-sticker-phones > div { overflow-wrap: anywhere; }
.vpx-sticker-details { padding-top: 1.5mm; }
.vpx-sticker-description { margin-top: .65mm; line-height: 1.1; overflow-wrap: anywhere; }
`;
