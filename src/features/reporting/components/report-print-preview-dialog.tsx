import { useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { PAGE_STYLES } from '@/features/printing/constants/page-styles';
import { useRoutedDocumentPrint } from '@/features/printing/hooks/use-routed-document-print';

export function ReportPrintPreviewDialog({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const contentRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const [printing, setPrinting] = useState(false);
  const print = useRoutedDocumentPrint({
    contentRef,
    documentTitle: title,
    layout: 'report-a4',
    pageStyle: PAGE_STYLES['report-a4'],
    showSystemDialog: true,
  });

  async function handlePrint() {
    if (!contentRef.current || printing) return;
    setPrinting(true);
    try {
      await print();
    } catch {
      toast.error('Could not open the print dialog. Try again.');
    } finally {
      setPrinting(false);
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden sm:max-w-4xl"
        onOpenAutoFocus={() => {
          if (document.activeElement instanceof HTMLElement)
            returnFocusRef.current = document.activeElement;
        }}
        onCloseAutoFocus={(event) => {
          if (!returnFocusRef.current?.isConnected) return;
          event.preventDefault();
          returnFocusRef.current.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>Print preview · {title}</DialogTitle>
          <DialogDescription>All rows from the loaded report are included.</DialogDescription>
        </DialogHeader>
        <div className="overflow-auto rounded-md border bg-white">
          <div ref={contentRef}>{children}</div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button type="button" onClick={() => void handlePrint()} disabled={printing}>
            {printing ? 'Printing…' : 'Print'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
