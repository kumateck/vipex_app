import { useRef, useState } from 'react';
import { Printer } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { PAGE_STYLES } from '@/features/printing/constants/page-styles';
import { useRoutedDocumentPrint } from '@/features/printing/hooks/use-routed-document-print';
import type { ParcelSearchRow } from '../../api/parcel.api';
import { CallQueuePrintDocument } from './call-queue-print-document';

const pageStyle = `${PAGE_STYLES['report-a4']}
  @media print {
    .call-queue-document { color: #111; font: 10pt Arial, sans-serif; }
    .call-queue-document h1 { margin: 0 0 3mm; font-size: 16pt; }
    .call-queue-document p { margin: 0 0 5mm; }
    .call-queue-document table { width: 100%; border-collapse: collapse; }
    .call-queue-document thead { display: table-header-group; }
    .call-queue-document tr { break-inside: avoid; }
    .call-queue-document th, .call-queue-document td {
      border: 1px solid #bbb; padding: 4px; text-align: left;
      vertical-align: top; overflow-wrap: anywhere;
    }
    .call-queue-document th { background: #eee; }
  }
`;

export function CallQueuePrint({
  rows,
  selected,
  page,
  disabled,
}: {
  rows: ParcelSearchRow[];
  selected: boolean;
  page: number;
  disabled: boolean;
}) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [printing, setPrinting] = useState(false);
  const print = useRoutedDocumentPrint({
    contentRef,
    documentTitle: 'Call Center Queue',
    layout: 'report-a4',
    pageStyle,
    showSystemDialog: true,
  });

  async function onPrint() {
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
    <>
      <Button
        type="button"
        variant="outline"
        disabled={disabled || printing || !rows.length}
        onClick={() => void onPrint()}
      >
        <Printer aria-hidden="true" />
        {selected ? `Print selected (${rows.length})` : 'Print current page'}
      </Button>
      <div hidden>
        <div ref={contentRef}>
          <CallQueuePrintDocument rows={rows} selected={selected} page={page} />
        </div>
      </div>
    </>
  );
}
