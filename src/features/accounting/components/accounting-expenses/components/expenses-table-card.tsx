import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { VxColumnDef } from '@/shared/datatable';
import type { ExpenseRequestRow } from '../../../api';
import { AccountingClientTable, AccountingTableSection } from '../../accounting-table';
import type { ExpensesPageView } from '../types/accounting-expenses.types';

const getRowId = (row: ExpenseRequestRow) => row.id;

export function ExpensesTableCard(props: {
  columns: VxColumnDef<ExpenseRequestRow>[];
  isFetching: boolean;
  pageDescription: string;
  pageTitle: string;
  rows: ExpenseRequestRow[];
  view: ExpensesPageView;
}) {
  if (props.view === 'main') {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Expense Workflow Pages</CardTitle>
          <CardDescription>
            Expense stages are now split into standalone pages for faster processing.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-muted-foreground">
            Navigate to `Expenses / Drafts`, `Expenses / Approvals`, `Expenses / Payments`,
            `Expenses / Posting`, and `Expenses / History` from the Accounting menu.
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <AccountingTableSection title={props.pageTitle} description={props.pageDescription}>
      <AccountingClientTable
        label={props.pageTitle}
        tableId={`expenses-${props.view}`}
        columns={props.columns}
        getRowId={getRowId}
        rows={props.rows}
        loading={props.isFetching && props.rows.length === 0}
        refreshing={props.isFetching && props.rows.length > 0}
        searchPlaceholder="Search expense requests"
        emptyTitle="No expense requests"
      />
    </AccountingTableSection>
  );
}
