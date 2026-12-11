import type { RefObject } from 'react';
import { useReactToPrint } from 'react-to-print';
import { toast } from 'sonner';
import { waitForPrintImages } from '@/shared/printing/wait-for-print-images';
import { insertA4Letterhead, prepareLandscapeReceipt } from '@/shared/printing';
import { PAGE_STYLES } from '../constants/page-styles';
import { useReceiptPaperFormat } from './use-receipt-paper-format';

type UseManagedReactPrintOptions = {
  contentRef: RefObject<Element | Text | null>;
  documentTitle: string;
  pageStyle: string;
  onAfterPrint?: () => void;
  /** A4 document: adds the ViPex letterhead and lets it run onto several pages. */
  a4?: boolean;
};

/** Prints the react-to-print frame after `before` (ahead of image loading) and `after` run. */
async function printFrame(
  iframe: HTMLIFrameElement,
  steps: { before?: (document: Document) => void; after?: (document: Document) => void },
) {
  const document = iframe.contentDocument;
  const printWindow = iframe.contentWindow;
  if (!document || !printWindow) throw new Error('Print document is unavailable');
  steps.before?.(document);
  await waitForPrintImages(document);
  steps.after?.(document);
  printWindow.focus();
  printWindow.print();
}

export function useManagedReactPrint(options: UseManagedReactPrintOptions) {
  const { contentRef, documentTitle, pageStyle, onAfterPrint } = options;
  const a4 = options.a4 ?? pageStyle === PAGE_STYLES['report-a4'];
  const paper = useReceiptPaperFormat();
  const landscapeRoll =
    pageStyle === PAGE_STYLES['invoice-a5-receipt'] && paper === 'xprinter-80mm-landscape';
  const receiptStyle =
    pageStyle === PAGE_STYLES['invoice-a5-receipt'] && paper !== 'a5'
      ? PAGE_STYLES[paper === 'xprinter-58mm' ? 'receipt-58mm' : 'receipt-80mm']
      : pageStyle;

  return useReactToPrint({
    contentRef,
    documentTitle,
    pageStyle: receiptStyle,
    print: landscapeRoll
      ? (iframe) =>
          printFrame(iframe, {
            after: (document) => {
              if (prepareLandscapeReceipt(document) === undefined)
                throw new Error('Landscape receipt content is missing');
            },
          })
      : a4
        ? (iframe) => printFrame(iframe, { before: insertA4Letterhead })
        : undefined,
    onBeforePrint: async () => {
      const content = contentRef.current;
      if (content instanceof Element) await waitForPrintImages(content);
    },
    onAfterPrint,
    onPrintError: (_location, error) =>
      toast.error(error.message || 'Print images could not be prepared'),
  });
}
