import { PORTRAIT_STICKER_SIZE_MM } from '@/shared/printing';
import type { PrintLayout } from '../types';
import { receiptRollPageStyle } from './receipt-roll-page-style';

const BASE_STYLE = `
  @media print {
    html, body {
      margin: 0;
      padding: 0;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
  }
`;

export const PAGE_STYLES: Record<PrintLayout, string> = {
  'thermal-sticker': `
    ${BASE_STYLE}
    @media print {
      @page {
        size: ${PORTRAIT_STICKER_SIZE_MM}mm ${PORTRAIT_STICKER_SIZE_MM}mm;
        margin: 0;
      }
      body {
        width: ${PORTRAIT_STICKER_SIZE_MM}mm;
      }
    }
  `,
  'invoice-a5': `
    ${BASE_STYLE}
    @media print {
      @page {
        size: A5 portrait;
        margin: 8mm;
      }
    }
  `,
  'invoice-a5-receipt': `
    ${BASE_STYLE}
    @media print {
      @page {
        size: A5 landscape;
        margin: 0;
      }
      html, body {
        width: 210mm;
        height: 148mm;
      }
      body {
        margin: 0;
        padding: 6mm;
        box-sizing: border-box;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
      }
    }
  `,
  'receipt-80mm': receiptRollPageStyle(80),
  'receipt-58mm': receiptRollPageStyle(58),
  'report-a4': `
    ${BASE_STYLE}
    @media print {
      @page {
        size: A4 portrait;
        margin: 10mm;
      }
    }
  `,
};
