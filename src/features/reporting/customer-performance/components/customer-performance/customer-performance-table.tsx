import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { CustomerPerformanceRow } from '@/shared/reporting';
import { customerPerformanceHeaders, formatCustomerPerformanceRow } from '../../utils';

type Props = {
  rows: CustomerPerformanceRow[];
  page: number;
  pageCount: number;
  pageSize: number;
  pageStart: number;
  onPageChange: (page: number) => void;
};

export function CustomerPerformanceTable({
  rows,
  page,
  pageCount,
  pageSize,
  pageStart,
  onPageChange,
}: Props) {
  return (
    <>
      <Table aria-label="Customers ranked by total paid">
        <TableHeader>
          <TableRow>
            {customerPerformanceHeaders.map((header, index) => (
              <TableHead key={header} scope="col" className={index >= 4 ? 'text-right' : undefined}>
                {header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.slice(pageStart, pageStart + pageSize).map((row, index) => (
            <TableRow key={row.customerId}>
              {formatCustomerPerformanceRow(row, pageStart + index + 1).map((cell, column) => (
                <TableCell
                  key={customerPerformanceHeaders[column]}
                  className={column >= 4 ? 'whitespace-nowrap text-right tabular-nums' : undefined}
                >
                  {cell}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {pageCount > 1 ? (
        <nav
          aria-label="Customer report pages"
          className="flex flex-wrap items-center justify-end gap-2"
        >
          <span className="mr-2 text-sm text-muted-foreground" aria-live="polite">
            Page {page} of {pageCount}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= pageCount}
            onClick={() => onPageChange(page + 1)}
          >
            Next
          </Button>
        </nav>
      ) : null}
    </>
  );
}
