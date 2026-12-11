import { PRINT_LOGO_DATA_URI } from './print-logo';
import { STICKER_COMPLAINTS_LINE } from './sticker-details';

/** Marks the letterhead so it is never added twice to one document. */
export const A4_LETTERHEAD_ATTRIBUTE = 'data-vipex-letterhead';

export const A4_LETTERHEAD_COMPANY = 'VIPEX COMPANY LTD';
export const A4_LETTERHEAD_WEBSITE = 'www.vipexparcels.com';

/**
 * Lets an A4 document run onto as many pages as it needs. The app locks `html` and `body` to
 * one screen (`height: 100%; overflow: hidden` for its own scroller); a print copies that
 * style, which cut every long list after the first page.
 */
export const A4_FLOW_STYLE = `
  @media print {
    html, body {
      height: auto !important;
      min-height: 0 !important;
      overflow: visible !important;
    }
  }
`;

/**
 * The standard ViPex letterhead at the top of every A4 print: logo, company name and contact
 * line over a rule. Inline styles only, so it looks the same in the browser print frame and in
 * the desktop app's isolated print document.
 */
export function a4LetterheadHtml(): string {
  return `<div ${A4_LETTERHEAD_ATTRIBUTE}="true" style="display:flex;align-items:center;gap:4mm;padding-bottom:3mm;margin-bottom:5mm;border-bottom:0.5mm solid #111;font-family:Arial,Helvetica,sans-serif;color:#111;break-inside:avoid;"><img src="${PRINT_LOGO_DATA_URI}" alt="Vipex logo" style="width:16mm;height:16mm;object-fit:contain;" /><div><div style="font-size:18px;font-weight:700;letter-spacing:0.02em;line-height:1.2;">${A4_LETTERHEAD_COMPANY}</div><div style="font-size:10px;line-height:1.4;color:#333;">${STICKER_COMPLAINTS_LINE} &middot; ${A4_LETTERHEAD_WEBSITE}</div></div></div>`;
}

const BODY_OPEN = /<body\b[^>]*>/i;
const HEAD_CLOSE = /<\/head>/i;

/**
 * Adds the letterhead and the multi-page style to printable HTML: a full document (after
 * `<body>`, style before `</head>`) or a fragment (in front). Runs once per document.
 */
export function withA4Letterhead(html: string): string {
  if (html.includes(A4_LETTERHEAD_ATTRIBUTE)) return html;
  const letterhead = a4LetterheadHtml();
  const bodyOpen = BODY_OPEN.exec(html);
  if (!bodyOpen) return `<style>${A4_FLOW_STYLE}</style>${letterhead}${html}`;
  const at = bodyOpen.index + bodyOpen[0].length;
  const withBody = `${html.slice(0, at)}${letterhead}${html.slice(at)}`;
  return HEAD_CLOSE.test(withBody)
    ? withBody.replace(HEAD_CLOSE, `<style>${A4_FLOW_STYLE}</style></head>`)
    : withBody;
}

/** The same for a print frame that is already built (browser printing). */
export function insertA4Letterhead(document: Document): void {
  if (document.querySelector(`[${A4_LETTERHEAD_ATTRIBUTE}]`)) return;
  const style = document.createElement('style');
  style.textContent = A4_FLOW_STYLE;
  document.head.appendChild(style);
  document.body.insertAdjacentHTML('afterbegin', a4LetterheadHtml());
}
