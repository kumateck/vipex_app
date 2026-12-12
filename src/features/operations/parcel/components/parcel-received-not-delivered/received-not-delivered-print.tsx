import { Printer } from 'lucide-react';
import type { DateRange } from 'react-day-picker';
import { Button } from '@/components/ui/button';
import { parcelStatusLabel } from '@/shared/shipments/parcel-status-labels';
import type { ParcelSearchFilters } from '../../api/parcel.api';
import { receivedRangeLabel } from '../../utils/received-date-range';
import { ReceivedNotDeliveredPrintDocument } from './received-not-delivered-print-document';
import { useReceivedNotDeliveredPrint } from './use-received-not-delivered-print';

export function receivedFilterLabel(status?: number, range?: DateRange) {
  const statusText = status === undefined ? 'All not delivered' : parcelStatusLabel(status);
  return [receivedRangeLabel(range) || 'Any received date', statusText].join(' · ');
}

/** Prints every parcel matching the current filters, not just the page on screen. */
export function ReceivedNotDeliveredPrint(props: {
  filters: ParcelSearchFilters;
  search?: string;
  status?: number;
  range?: DateRange;
  disabled: boolean;
}) {
  const { contentRef, rows, truncated, printing, onPrint } = useReceivedNotDeliveredPrint(
    props.filters,
    props.search,
  );
  return (
    <>
      <Button
        type="button"
        variant="outline"
        disabled={props.disabled || printing}
        onClick={() => void onPrint()}
      >
        <Printer aria-hidden="true" />
        {printing ? 'Preparing…' : 'Print list'}
      </Button>
      <div hidden>
        <div ref={contentRef}>
          <ReceivedNotDeliveredPrintDocument
            rows={rows}
            filterLabel={receivedFilterLabel(props.status, props.range)}
            truncated={truncated}
          />
        </div>
      </div>
    </>
  );
}
