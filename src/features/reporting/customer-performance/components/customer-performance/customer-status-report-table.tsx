import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { PrintableReportSection } from '@/features/reporting/components/printable-report-document';

const pageSize = 50;

export function CustomerStatusReportTable({ section }: { section: PrintableReportSection }) {
  const [page, setPage] = useState(1);
  const pageCount = Math.ceil(section.rows.length / pageSize);
  const start = (page - 1) * pageSize;
  return (
    <section className="space-y-3">
      <h3 className="font-semibold">{section.heading}</h3>
      {section.rows.length ? (
        <Table aria-label={section.heading}>
          <TableHeader>
            <TableRow>
              {section.headers.map((header) => (
                <TableHead key={header} scope="col">
                  {header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {section.rows.slice(start, start + pageSize).map((row, index) => (
              <TableRow key={start + index}>
                {row.map((cell, column) => (
                  <TableCell key={section.headers[column]}>{cell}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <p className="text-sm text-muted-foreground">No customers matched these filters.</p>
      )}
      {pageCount > 1 ? (
        <nav
          aria-label={`${section.heading} pages`}
          className="flex items-center justify-end gap-2"
        >
          <span className="text-sm text-muted-foreground" aria-live="polite">
            Page {page} of {pageCount}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= pageCount}
            onClick={() => setPage(page + 1)}
          >
            Next
          </Button>
        </nav>
      ) : null}
    </section>
  );
}
