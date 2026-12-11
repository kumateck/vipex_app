import { useCallback, type RefObject } from 'react';
import { toast } from 'sonner';
import type { PrintLayout } from '../types';
import { createPrintableHtmlDocument } from '../services/html-document';
import { getPrintRuntime, printViaDesktop } from '../services/desktop-print';
import { useManagedReactPrint } from './use-managed-react-print';

type UseRoutedDocumentPrintOptions = {
  contentRef: RefObject<Element | null>;
  documentTitle: string;
  layout: Exclude<PrintLayout, 'thermal-sticker'>;
  pageStyle: string;
  onAfterPrint?: () => void;
  showSystemDialog?: boolean;
};

export function useRoutedDocumentPrint({
  contentRef,
  documentTitle,
  layout,
  pageStyle,
  onAfterPrint,
  showSystemDialog = false,
}: UseRoutedDocumentPrintOptions) {
  const printInBrowser = useManagedReactPrint({
    contentRef,
    documentTitle,
    pageStyle,
    onAfterPrint,
    a4: layout === 'report-a4',
  });

  return useCallback(async () => {
    const content = contentRef.current;
    if (getPrintRuntime() === 'desktop' && content instanceof HTMLElement) {
      const result = await printViaDesktop({
        html: createPrintableHtmlDocument({
          title: documentTitle,
          pageStyle,
          bodyHtml: content.outerHTML,
        }),
        layout,
        title: documentTitle,
        silent: showSystemDialog ? false : undefined,
      });
      if (result.ok) {
        onAfterPrint?.();
        return;
      }
      if (showSystemDialog) {
        if (!/(?:job|printing) cancell?ed|cancell?ed by/i.test(result.reason ?? '')) {
          toast.error('Could not open the print dialog. Try again.');
        }
        return;
      }
    }

    await printInBrowser();
  }, [
    contentRef,
    documentTitle,
    layout,
    onAfterPrint,
    pageStyle,
    printInBrowser,
    showSystemDialog,
  ]);
}
