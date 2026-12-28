import { useMemo, useRef } from 'react';
import { PAGE_STYLES } from '@/features/printing/constants/page-styles';
import { useRoutedDocumentPrint } from '@/features/printing/hooks/use-routed-document-print';
import type { ReportResult } from '../../reports-center/types/reports-center.types';
import { operationsApi } from '../services';
import type { View } from '../types';
import { salesSections } from '../utils/sales';
import { stockSections } from '../utils/stock';
import { useOperationFilters } from './use-operation-filters';

export function useOperationsReport({ kind, detail }: View) {
  const state = useOperationFilters(kind);
  const { filters, page, setPage, user, stock, viewer } = state;
  const result = operationsApi.useOperationsReportQuery(
    {
      kind,
      viewer,
      params: { ...(filters?.query ?? { to: '' }), page: detail ? page : undefined },
    },
    { skip: !page || !filters, refetchOnMountOrArgChange: true },
  );
  const run = () => (page === 1 ? void result.refetch() : setPage(1));
  const data = page && !result.isError ? result.currentData : undefined;
  const monthly = !!filters?.query.monthly || !filters?.query.from;
  const waitingOnly = !!filters?.query.waitingOnly;
  const built = useMemo(
    () =>
      data?.kind === 'branch-stock'
        ? stockSections(data, detail, monthly, waitingOnly)
        : data
          ? salesSections(data, detail, monthly)
          : null,
    [data, detail, monthly, waitingOnly],
  );
  const pages = data && built && detail ? Math.ceil(built.count / data.pageSize) : 1;
  const batch =
    pages > 1
      ? `Batch ${page} of ${pages} · ${data?.pageSize} rows per register. Totals cover the entire period.`
      : '';
  const title =
    (stock ? 'Branch Stock' : 'Cashier Shift Sales') + (detail ? ' Report' : ' Statistics');
  const report: ReportResult = {
    title,
    description:
      built?.note ??
      (stock
        ? 'Find parcels by receipt date and current pickup status.'
        : 'Review shift sales, payment methods and daily handovers to Accounts.'),
    csvFilename: kind + (detail ? '-report' : '-statistics') + (batch ? '-' + page : '') + '.csv',
    generatedAt: data?.generatedAt,
    loading: result.isFetching,
    emptyMessage: 'No matching records.',
    summary: built?.summary ?? [],
    sections: built?.sections ?? [],
    filters: [...(filters?.labels ?? []), ...(batch ? [{ label: 'Details', value: batch }] : [])],
  };
  const printRef = useRef<HTMLDivElement>(null);
  const print = useRoutedDocumentPrint({
    contentRef: printRef,
    documentTitle: title,
    layout: 'report-a4',
    pageStyle: PAGE_STYLES['report-a4'],
  });
  const context = { companyName: user?.company?.name ?? 'Company', generatedBy: user?.fullname };
  const otherUrl = detail
    ? '/reports/statistics/' + kind
    : stock
      ? '/reports/parcels/branch-stock'
      : '/reports/cashier/shift-sales';
  return {
    state,
    run,
    report,
    data,
    pages,
    batch,
    printRef,
    print,
    context,
    otherUrl,
    waitingOnly,
    error: page ? result.error : undefined,
    retry: result.refetch,
    empty: built?.count === 0,
  };
}
