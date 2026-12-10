import type { ReactNode } from 'react';
import {
  ServerDataTable,
  type ServerDataTableProps,
  type SortingState,
  type VxRow,
} from '@/shared/datatable';
import { FilterBar, ListPage } from '@/shared/layout';
import type { EntityAuditLog } from '../../api';
import { AuditKpiRow } from '../audit-kpi-row';
import { AuditReportActions } from '../audit-report-actions';
import { AuditDateRangeFilter } from './audit-date-range-filter';

type DateRange = {
  from: string;
  to: string;
  setFrom: (value: string) => void;
  setTo: (value: string) => void;
};

type TableProps<TRow extends VxRow> = Omit<
  ServerDataTableProps<TRow>,
  'label' | 'tableId' | 'columns' | 'getRowId' | 'toolbar' | 'sorting' | 'onSortingChange'
>;

interface AuditReportViewProps<TRow extends VxRow> {
  title: string;
  description: string;
  tableId: string;
  columns: ServerDataTableProps<TRow>['columns'];
  getRowId: (row: TRow) => string;
  table: {
    search: string;
    setSearch: (value: string) => void;
    sorting: SortingState;
    onSortingChange: (sorting: SortingState) => void;
  };
  tableProps: TableProps<TRow>;
  dates: DateRange;
  searchPlaceholder: string;
  /** Extra filter controls (module, user, signal) shown before the dates. */
  filters?: ReactNode;
  /** True when any filter besides search and dates is set. */
  filtered?: boolean;
  onReset: () => void;
  /** Raw audit rows for the KPI row and CSV export; omit to show neither. */
  auditRows?: EntityAuditLog[];
  exportPrefix?: string;
  loading?: boolean;
}

/** Audit report layout: header with Export/Print, KPI row, then the filtered audit table. */
export function AuditReportView<TRow extends VxRow>(props: AuditReportViewProps<TRow>) {
  const { table, dates, auditRows } = props;
  const active =
    table.search.trim() !== '' || Boolean(dates.from || dates.to) || Boolean(props.filtered);

  return (
    <ListPage
      title={props.title}
      description={props.description}
      actions={
        auditRows && props.exportPrefix ? (
          <AuditReportActions
            filenamePrefix={props.exportPrefix}
            rows={auditRows}
            disabled={props.loading}
          />
        ) : undefined
      }
      aboveTable={
        auditRows ? <AuditKpiRow rows={auditRows} loading={Boolean(props.loading)} /> : undefined
      }
    >
      <ServerDataTable
        label={props.title}
        tableId={props.tableId}
        columns={props.columns}
        getRowId={props.getRowId}
        sorting={table.sorting}
        onSortingChange={table.onSortingChange}
        columnToggle
        emptyTitle={active ? 'No audit events match these filters' : 'No audit events yet'}
        toolbar={
          <FilterBar
            search={{
              value: table.search,
              onChange: table.setSearch,
              placeholder: props.searchPlaceholder,
            }}
            active={active}
            onReset={props.onReset}
          >
            {props.filters}
            <AuditDateRangeFilter
              from={dates.from}
              to={dates.to}
              onFromChange={dates.setFrom}
              onToChange={dates.setTo}
            />
          </FilterBar>
        }
        {...props.tableProps}
      />
    </ListPage>
  );
}
