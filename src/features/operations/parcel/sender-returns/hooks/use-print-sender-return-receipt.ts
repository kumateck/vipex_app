import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { PAGE_STYLES } from '@/features/printing/constants/page-styles';
import { useManagedReactPrint } from '@/features/printing/hooks/use-managed-react-print';
import { useReceiptPaperFormat } from '@/features/printing/hooks/use-receipt-paper-format';
import { getPrintRuntime, printViaDesktop } from '@/features/printing/services/desktop-print';
import { createPrintableHtmlDocument } from '@/features/printing/services/html-document';
import type { SenderReturnReceipt } from '@/shared/shipments/sender-return';

export function usePrintSenderReturnReceipt(receipt: SenderReturnReceipt | undefined) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [printing, setPrinting] = useState(false);
  const paper = useReceiptPaperFormat();
  const title = `return-payment-receipt-${receipt?.bookingCode ?? ''}`;
  const pageStyle = PAGE_STYLES['invoice-a5-receipt'];
  const printInBrowser = useManagedReactPrint({ contentRef, documentTitle: title, pageStyle });

  async function print() {
    if (!receipt || !contentRef.current || printing) return;
    if (getPrintRuntime() === 'web') {
      printInBrowser();
      return;
    }
    setPrinting(true);
    try {
      const result = await printViaDesktop({
        layout: 'invoice-a5-receipt',
        title,
        html: createPrintableHtmlDocument({
          title,
          bodyHtml: contentRef.current.outerHTML,
          pageStyle,
        }),
      });
      if (!result.ok) toast.error(result.reason ?? 'Could not print the return receipt');
    } catch {
      toast.error('Could not print the return receipt');
    } finally {
      setPrinting(false);
    }
  }

  return { contentRef, paper, print, printing };
}
