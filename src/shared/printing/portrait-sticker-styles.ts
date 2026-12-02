export const PORTRAIT_STICKER_SIZE_MM = 100;

// Embedded with the sticker so the browser, desktop and mobile print documents can stand alone.
export const PORTRAIT_STICKER_STYLES = `
.portrait-parcel-sticker {
  box-sizing: border-box; width: ${PORTRAIT_STICKER_SIZE_MM}mm; height: ${PORTRAIT_STICKER_SIZE_MM}mm; padding: 2mm;
  display: grid; grid-template-rows: 21mm 14mm 8mm 30mm 23mm;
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

.vpx-sticker-route, .vpx-sticker-payment, .vpx-sticker-footer {
  border-top: .27mm solid #111; min-width: 0; min-height: 0;
}
.vpx-sticker-route {
  display: grid; grid-template-columns: 30mm minmax(0, 1fr) 21mm;
  align-items: center; gap: 2mm;
}
.vpx-sticker-route > *, .vpx-sticker-footer > * { min-width: 0; }
.vpx-sticker-label {
  display: block; font-size: 2mm; line-height: 2.2mm; font-weight: 700; text-transform: uppercase;
}
.vpx-sticker-destination, .vpx-sticker-location, .vpx-sticker-source-value, .vpx-sticker-name {
  display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2;
  overflow: hidden; overflow-wrap: anywhere; font-weight: 700;
}
.vpx-sticker-destination { margin-top: .55mm; line-height: 1.02; }
.vpx-sticker-location {
  margin-top: .55mm; font-size: 2.55mm; line-height: 2.45mm; -webkit-line-clamp: 4;
}
.vpx-sticker-source { padding-left: 2mm; border-left: .2mm solid #111; }
.vpx-sticker-source .vpx-sticker-label { font-size: 1.7mm; white-space: nowrap; }
.vpx-sticker-source-value { margin-top: .55mm; font-size: 2.9mm; }

.vpx-sticker-payment { display: flex; align-items: center; gap: 2mm; }
.vpx-sticker-payment-state { flex: 1 1 auto; font-size: 3.8mm; line-height: 1; font-weight: 900; }
.vpx-sticker-home-delivery { margin-top: .45mm; font-size: 1.9mm; line-height: 1.05; font-weight: 900; }
.vpx-sticker-amount { flex: 0 0 auto; font-size: 3.4mm; font-weight: 900; }
.vpx-sticker-note { flex: 0 0 22mm; font-size: 1.6mm; line-height: 1.12; font-weight: 700; }

.vpx-sticker-footer {
  display: grid; grid-template-columns: minmax(0, 1fr) 24mm; grid-template-rows: minmax(0, 1fr); gap: 2mm;
}
.vpx-sticker-footer > :last-child { padding: 1.25mm 0 0 1.5mm; border-left: .2mm solid #111; }
.vpx-sticker-contact-heading { display: flex; align-items: center; justify-content: space-between; min-height: 3mm; gap: 1mm; }
.vpx-sticker-cs { border: .3mm solid #111; padding: .2mm .8mm; font-size: 2.4mm; font-weight: 900; }
.vpx-sticker-name { margin-top: .25mm; line-height: 1.03; }
.vpx-sticker-phones { margin-top: .25mm; font-size: 2.5mm; line-height: 2.6mm; font-weight: 700; }
.vpx-sticker-phones > div { min-width: 0; overflow-wrap: anywhere; }
.vpx-sticker-receiver {
  display: flex; flex-direction: column; justify-content: center;
  min-width: 0; min-height: 0; margin-bottom: 1mm;
  border: .4mm solid #111; padding: .7mm 2mm;
}
.vpx-sticker-receiver .vpx-sticker-label { font-size: 2.8mm; line-height: 3.1mm; }
.vpx-sticker-receiver .vpx-sticker-name { margin-top: .4mm; line-height: 1; }
.vpx-sticker-receiver .vpx-sticker-phones {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(43mm, 1fr));
  gap: 0 2mm; margin-top: .7mm; font-size: 7.4mm; line-height: 1;
  font-variant-numeric: tabular-nums; font-weight: 900;
}
.vpx-sticker-receiver .vpx-sticker-phones > :only-child { font-size: 8.2mm; }
.vpx-sticker-receiver .vpx-sticker-phones > .vpx-sticker-phone-long { font-size: 3.8mm; }
.vpx-sticker-receiver .vpx-sticker-phones > .vpx-sticker-phone-formatted { font-size: 5.4mm; }
.vpx-sticker-details { padding: 1.25mm 0 .75mm; }
.vpx-sticker-description { margin-top: .65mm; line-height: 1.1; overflow-wrap: anywhere; }
`;
