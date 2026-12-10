import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  PrintableReportDocument,
  type PrintableReportDocumentProps,
} from '@/features/reporting/components/printable-report-document';
import { ReportFiltersDialog } from '@/features/reporting/components/report-filters-dialog';
import { ReportPrintPreviewDialog } from '@/features/reporting/components/report-print-preview-dialog';
import { CustomerStatusReportTable } from './customer-status-report-table';

type Props = {
  title: string;
  description: string;
  document: PrintableReportDocumentProps | undefined;
  isFetching: boolean;
  isError: boolean;
  filters: ReactNode;
  load: () => void;
};

export function CustomerStatusReportPage({
  title,
  description,
  document,
  isFetching,
  isError,
  filters,
  load,
}: Props) {
  const [printDocument, setPrintDocument] = useState<PrintableReportDocumentProps>();

  return (
    <div className="w-full space-y-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{title}</h1>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ReportFiltersDialog
            hasReport={Boolean(document)}
            loading={isFetching}
            onApply={() => {
              setPrintDocument(undefined);
              load();
            }}
          >
            {filters}
          </ReportFiltersDialog>
          <Button
            variant="outline"
            disabled={!document || isFetching}
            onClick={() => setPrintDocument(document)}
          >
            Print preview
          </Button>
        </div>
      </div>
      <div className="max-w-full">
        <div className="pb-6">
          <div className="space-y-4">
            {isError ? (
              <p role="alert" className="text-sm text-destructive">
                Could not load the report. Check the filters and try again.
              </p>
            ) : null}
            {document ? (
              <Card aria-busy={isFetching}>
                <CardHeader>
                  <CardTitle>Report results</CardTitle>
                  <dl className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
                    {document.filters?.map(({ label, value }) => (
                      <div key={label}>
                        <dt className="text-muted-foreground">{label}</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                  </dl>
                </CardHeader>
                <CardContent className="space-y-5">
                  {document.sections.map((section) => (
                    <CustomerStatusReportTable
                      key={`${document.generatedAt}-${section.heading}`}
                      section={section}
                    />
                  ))}
                </CardContent>
              </Card>
            ) : null}
          </div>
        </div>
      </div>
      {document && printDocument ? (
        <ReportPrintPreviewDialog title={title} onClose={() => setPrintDocument(undefined)}>
          <PrintableReportDocument {...printDocument} />
        </ReportPrintPreviewDialog>
      ) : null}
    </div>
  );
}
