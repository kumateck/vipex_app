import { useCallback, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { toast } from 'sonner';
import { PAGE_STYLES } from '@/features/printing/constants/page-styles';
import { useRoutedDocumentPrint } from '@/features/printing/hooks/use-routed-document-print';
import {
  useLazySearchParcelsQuery,
  type ParcelSearchFilters,
  type ParcelSearchRow,
} from '../../api/parcel.api';
import { PRINT_BATCH_SIZE, PRINT_ROW_LIMIT, RECEIVED_NOT_DELIVERED_SORT } from './constants';

const pageStyle = `${PAGE_STYLES['report-a4']}
  @media print {
    .received-not-delivered-document { color: #111; font: 9pt Arial, sans-serif; }
    .received-not-delivered-document h1 { margin: 0 0 2mm; font-size: 15pt; }
    .received-not-delivered-document p { margin: 0 0 4mm; }
    .received-not-delivered-document table { width: 100%; border-collapse: collapse; }
    .received-not-delivered-document thead { display: table-header-group; }
    .received-not-delivered-document tr { break-inside: avoid; }
    .received-not-delivered-document th, .received-not-delivered-document td {
      border: 1px solid #bbb; padding: 3px 4px; text-align: left;
      vertical-align: top; overflow-wrap: anywhere;
    }
    .received-not-delivered-document th { background: #eee; }
  }
`;

/**
 * Loads every parcel matching the page's filters and search (not just the visible page), oldest
 * received first, then prints them on A4 with the letterhead.
 */
export function useReceivedNotDeliveredPrint(filters: ParcelSearchFilters, search?: string) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [rows, setRows] = useState<ParcelSearchRow[]>([]);
  const [truncated, setTruncated] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [fetchPage] = useLazySearchParcelsQuery();
  const print = useRoutedDocumentPrint({
    contentRef,
    documentTitle: 'Received, Not Delivered',
    layout: 'report-a4',
    pageStyle,
    showSystemDialog: true,
  });

  const loadAll = useCallback(async () => {
    const all: ParcelSearchRow[] = [];
    for (let page = 1; all.length < PRINT_ROW_LIMIT; page += 1) {
      const result = await fetchPage({
        page,
        pageSize: PRINT_BATCH_SIZE,
        search,
        sort: RECEIVED_NOT_DELIVERED_SORT,
        filters,
      }).unwrap();
      all.push(...result.data);
      if (result.data.length < PRINT_BATCH_SIZE) return { rows: all, truncated: false };
    }
    return { rows: all.slice(0, PRINT_ROW_LIMIT), truncated: true };
  }, [fetchPage, filters, search]);

  const onPrint = useCallback(async () => {
    if (printing) return;
    setPrinting(true);
    try {
      const loaded = await loadAll();
      if (!loaded.rows.length) {
        toast.info('No parcels match these filters.');
        return;
      }
      // Render the rows into the hidden document before the print frame copies it.
      flushSync(() => {
        setRows(loaded.rows);
        setTruncated(loaded.truncated);
      });
      await print();
    } catch {
      toast.error('Could not print the list. Try again.');
    } finally {
      setPrinting(false);
    }
  }, [loadAll, print, printing]);

  return { contentRef, rows, truncated, printing, onPrint };
}
