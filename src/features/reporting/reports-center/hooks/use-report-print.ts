import { useRef } from 'react';
import { PAGE_STYLES } from '@/features/printing/constants/page-styles';
import { useRoutedDocumentPrint } from '@/features/printing/hooks/use-routed-document-print';
import type { ReportKey } from '../types/reports-center.types';
import { reportLabel } from '../utils/report-meta';

/** A4 print of the report document, named after the report. */
export function useReportPrint(report: ReportKey) {
  const printRef = useRef<HTMLDivElement>(null);
  const print = useRoutedDocumentPrint({
    contentRef: printRef,
    documentTitle: reportLabel(report).toLowerCase().replaceAll(/\s+/g, '-'),
    layout: 'report-a4',
    pageStyle: PAGE_STYLES['report-a4'],
  });
  return { printRef, print };
}
