import { memo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatMoneyPsw } from '@/features/dashboard/utils/formatters';
import { tableDateTime } from '@/shared/datatable';
import type { CashSessionRow } from '../../types/analytics-data.types';

/** Cashier shift sessions in the period with their transaction count and gross takings. */
export const CashSessionsTable = memo(function CashSessionsTable({
  rows,
}: {
  rows: CashSessionRow[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Shift Sessions</CardTitle>
        <CardDescription>Cashier sessions in the period for the selected scope.</CardDescription>
      </CardHeader>
      <CardContent>
        {rows.length ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Started</TableHead>
                <TableHead>Cashier</TableHead>
                <TableHead>Branch</TableHead>
                <TableHead className="text-right">Transactions</TableHead>
                <TableHead className="text-right">Gross</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>{tableDateTime(row.date)}</TableCell>
                  <TableCell>{row.cashierName}</TableCell>
                  <TableCell>{row.branchName}</TableCell>
                  <TableCell className="text-right">{row.transactions}</TableCell>
                  <TableCell className="text-right">{formatMoneyPsw(row.grossPsw)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <p className="text-muted-foreground text-sm">No shift sessions in this period.</p>
        )}
      </CardContent>
    </Card>
  );
});
